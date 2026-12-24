// Stand-ins for Supabase and an AI provider, so the browser tests need no accounts, no keys and no internet.
// Port 54321: a small Supabase. It runs our REAL migrations, and every request as the signed-in user, so the rules in
// the database count here too. It only understands the kinds of requests ForgeSpace makes.
// Port 3009: a small AI server. The name of the model decides what it answers.
import http from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { createDatabase } from "./database.mjs";

const db = await createDatabase();

const readBody = async (request) => {
  let text = "";
  for await (const piece of request) text += piece;
  return text ? JSON.parse(text) : {};
};
const reply = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(body === undefined ? "" : JSON.stringify(body));
};

// ─── Signing in ───────────────────────────────────────────────────────────

const encode = (part) => Buffer.from(JSON.stringify(part)).toString("base64url");
const challenges = new Map(); // one-time code → what the browser has to prove, and who is signing in
const accounts = new Map(); // email → { id, email, password, isConfirmed }, for people who don't use Google
const signedIn = new Map(); // id → how and with which email they signed in, to renew their session
const ownNames = new Map(); // id → the name they typed under "Edit my details"
const emails = new Map(); // email → the newest email we "sent" there: what it's for, and the codes in its link

// method: how they signed in. Supabase notes it in the login token as "amr".
function sessionFor(id, method = "oauth", email) {
  const now = Math.floor(Date.now() / 1000);
  signedIn.set(id, [method, email]);
  const person = email ? { email, user_metadata: {} } : { email: "test@example.invalid", user_metadata: { full_name: "Test User" } };
  if (ownNames.has(id)) person.user_metadata.display_name = ownNames.get(id);
  const user = { id, aud: "authenticated", role: "authenticated", ...person };
  const claims = { sub: id, email: user.email, role: user.role, iat: now, exp: now + 3600, amr: [{ method, timestamp: now }], user_metadata: user.user_metadata };
  const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.${encode("not really signed")}`;
  return { access_token: token, refresh_token: id, token_type: "bearer", expires_in: 3600, expires_at: now + 3600, user };
}

function claimsOf(request) {
  try {
    return JSON.parse(Buffer.from(request.headers.authorization.split(".")[1], "base64url"));
  } catch {
    return null; // nobody is signed in
  }
}

// A link in our own email texts carries a token. A link in Supabase's standard texts ends with a code, like Google's.
function sendEmail(account, type, challenge) {
  const [token_hash, code] = [`pkce_${randomUUID().replaceAll("-", "")}`, randomUUID()];
  challenges.set(code, { id: account.id, challenge, method: type === "recovery" ? "recovery" : "email/signup", account });
  emails.set(account.email, { type, token_hash, code });
}

async function handleEmailSignIn(url, method, body, claims, response) {
  const refuse = (status, error_code) => reply(response, status, { code: status, error_code, msg: error_code });
  const account = accounts.get(body.email);

  switch (`${method} ${url.pathname}`) {
    case "POST /auth/v1/signup": {
      if (account?.isConfirmed) return reply(response, 200, { id: randomUUID(), email: body.email, identities: [] }); // looks like a new one
      const created = account ?? { id: randomUUID(), email: body.email, password: body.password, isConfirmed: false };
      if (!account) await db.query("insert into auth.users (id, email) values ($1, $2)", [created.id, created.email]);
      accounts.set(created.email, created);
      sendEmail(created, "email", body.code_challenge);
      return reply(response, 200, { id: created.id, email: created.email, identities: [{}] });
    }
    case "POST /auth/v1/token":
      if (!account || account.password !== body.password) return refuse(400, "invalid_credentials");
      if (!account.isConfirmed) return refuse(400, "email_not_confirmed");
      return reply(response, 200, sessionFor(account.id, "password", account.email));
    case "POST /auth/v1/resend":
      if (account && !account.isConfirmed) sendEmail(account, "email", body.code_challenge);
      return reply(response, 200, {});
    case "POST /auth/v1/recover":
      if (account) sendEmail(account, "recovery", body.code_challenge);
      return reply(response, 200, {});
    case "POST /auth/v1/verify": {
      const [address, email] = [...emails].find(([, sent]) => sent.token_hash === body.token_hash && sent.type === body.type) ?? [];
      if (!email) return refuse(403, "otp_expired");
      emails.delete(address);
      const owner = accounts.get(address);
      owner.isConfirmed = true;
      return reply(response, 200, sessionFor(owner.id, "otp", address));
    }
    case "PUT /auth/v1/user": {
      const owner = claims && accounts.get(claims.email);
      if (!owner) return refuse(401, "session_not_found");
      if (owner.password === body.password) return refuse(422, "same_password");
      owner.password = body.password;
      return reply(response, 200, { id: owner.id, email: owner.email });
    }
    case "GET /auth/v1/test-mailbox": // only for the tests: read the newest email
      return reply(response, 200, emails.get(url.searchParams.get("email")) ?? null);
  }
  reply(response, 401, { message: "not signed in" });
}

async function handleSignIn(url, method, body, claims, response) {
  if (url.pathname === "/auth/v1/authorize") {
    // Google would ask who you are here. We make a new user every time, so tests never get in each other's way.
    const [id, code] = [randomUUID(), randomUUID()];
    await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@example.invalid`]);
    challenges.set(code, { id, challenge: url.searchParams.get("code_challenge") });
    response.writeHead(302, { location: `${url.searchParams.get("redirect_to")}?code=${code}` });
    return response.end();
  }
  if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
    const known = challenges.get(body.auth_code);
    challenges.delete(body.auth_code);
    const isSameBrowser = known?.challenge === createHash("sha256").update(body.code_verifier).digest("base64url");
    if (!isSameBrowser) return reply(response, 400, { message: "wrong code" });
    if (known.account) known.account.isConfirmed = true;
    return reply(response, 200, sessionFor(known.id, known.method, known.account?.email));
  }
  if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "refresh_token") {
    const id = body.refresh_token;
    return signedIn.has(id) ? reply(response, 200, sessionFor(id, ...signedIn.get(id))) : reply(response, 400, { error_code: "refresh_token_not_found" });
  }
  if (url.pathname === "/auth/v1/user" && method === "PUT" && claims && body.data) {
    ownNames.set(claims.sub, body.data.display_name);
    return reply(response, 200, { id: claims.sub, email: claims.email });
  }
  if (url.pathname === "/auth/v1/user" && method === "GET" && claims) return reply(response, 200, { id: claims.sub, email: claims.email });
  if (url.pathname === "/auth/v1/logout") return reply(response, 204);
  return handleEmailSignIn(url, method, body, claims, response);
}

// ─── Reading and writing tables ───────────────────────────────────────────

const quote = (name) => `"${name.replaceAll('"', "")}"`;

// "name, model_calls(model)" → SQL. Brackets mean: also get this from the table it points at.
function columnsFor(select, table, search) {
  return select
    .match(/\w+\([^)]*\)|\*|\w+/g)
    .map((part) => {
      const [, other, columns] = part.match(/^(\w+)\((.*)\)$/) ?? [];
      if (part === "*") return "*";
      if (!other) return `${quote(table)}.${quote(part)}`;
      if (columns === "count") {
        const waiting = search.get(`${other}.embedding`) === "is.null" ? "and embedding is null" : "";
        return `(select json_agg(x) from (select count(*)::int as count from public.${quote(other)} where document_id = ${quote(table)}.id ${waiting}) x) as ${quote(other)}`;
      }
      const link = other === "projects" ? "project_id" : "model_call_id";
      return `(select row_to_json(x) from (select ${columns.split(",").map((name) => quote(name.trim())).join(",")} from public.${quote(other)} where id = ${quote(table)}.${link}) x) as ${quote(other)}`;
    })
    .join(", ");
}

async function runQuery(tx, { method, table, rpc, search, body }) {
  if (rpc) {
    const args = Object.keys(body).map((name, i) => `${quote(name)} => $${i + 1}`).join(", ");
    const values = Object.values(body).map((value) => (value && typeof value === "object" ? JSON.stringify(value) : value));
    const { rows } = await tx.query(`select * from public.${quote(rpc)}(${args})`, values);
    return rpc === "search_documents" ? rows : rows[0]?.[rpc]; // the others return one value, not a table
  }

  const filters = [...search].filter(([, value]) => value.startsWith("eq."));
  const values = filters.map(([, value]) => value.slice(3));
  const conditions = filters.map(([name], i) => `${quote(table)}.${quote(name)} = $${i + 1}`);
  for (const [name, value] of search) if (value === "not.is.null") conditions.push(`${quote(table)}.${quote(name)} is not null`);
  const where = conditions.length ? `where ${conditions.join(" and ")}` : "";
  const returning = `returning ${columnsFor(search.get("select") ?? "*", table, search)}`;
  const target = `public.${quote(table)}`;

  if (method === "GET") {
    const [orderBy, direction] = search.get("order")?.split(".") ?? [];
    const order = orderBy ? `order by ${quote(orderBy)} ${direction === "desc" ? "desc" : "asc"}` : "";
    const limit = search.has("limit") ? `limit ${Number(search.get("limit"))}` : "";
    return (await tx.query(`select ${columnsFor(search.get("select"), table, search)} from ${target} ${where} ${order} ${limit}`, values)).rows;
  }
  // Answering with the rows needs the right to read them, so only do it when asked, like the real one.
  const answer = search.has("select") ? returning : "";
  if (method === "DELETE") return (await tx.query(`delete from ${target} ${where} ${answer}`, values)).rows;
  if (method === "PATCH") {
    const changes = Object.keys(body).map((name, i) => `${quote(name)} = $${values.length + i + 1}`).join(", ");
    return (await tx.query(`update ${target} set ${changes} ${where} ${answer}`, [...values, ...Object.values(body)])).rows;
  }
  const rows = [body].flat();
  const names = [...new Set(rows.flatMap(Object.keys))].map(quote).join(", ");
  const insert = `insert into ${target} (${names}) select ${names} from json_populate_recordset(null::${target}, $1::json) ${answer}`;
  return (await tx.query(insert, [JSON.stringify(rows)])).rows;
}

http
  .createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname === "/ready") return reply(response, 200);
    const body = await readBody(request);
    const claims = claimsOf(request);
    if (url.pathname.startsWith("/auth/")) return handleSignIn(url, request.method, body, claims, response);

    const [, rpc, table] = url.pathname.match(/^\/rest\/v1\/(?:rpc\/(\w+)|(\w+))$/) ?? [];
    try {
      const result = await db.transaction(async (tx) => {
        await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims ?? {})]);
        await tx.exec(`set local role ${claims ? "authenticated" : "anon"}`);
        return runQuery(tx, { method: request.method, table, rpc, search: url.searchParams, body });
      });
      if (!request.headers.accept?.includes("vnd.pgrst.object")) return reply(response, 200, result ?? null);
      if (result.length === 1) return reply(response, 200, result[0]);
      reply(response, 406, { code: "PGRST116", message: "Not exactly one row" });
    } catch (error) {
      const status = error.code === "42501" ? 403 : error.code?.startsWith("PT") ? Number(error.code.slice(2)) : 400;
      reply(response, status, { code: error.code, message: error.message });
    }
  })
  .listen(54321, "127.0.0.1");

// ─── The AI ───────────────────────────────────────────────────────────────

const plan = {
  summary: "A small web app where home cooks save recipes.",
  requirements: [{ title: "Save a recipe", detail: "It's still there after a refresh.", priority: "must" }],
  design: { overview: "One app and one database.", stack: [{ title: "App: Next.js", detail: "One tool." }], data: [] },
  milestones: [{ title: "Recipes work", tasks: [{ title: "Create the project", detail: "An empty app.", size: "small" }, { title: "Build the form", detail: "", size: "medium" }] }],
};
const answers = {
  "test-planner": () => JSON.stringify(plan),
  "test-chat": () => "Hello! <img src=x onerror=alert(1)> ![x](https://attacker.example/steal) That's **all**.",
  // Answers with the start of the passage that fits best, and names it.
  "test-reader": (question) => `The manual says: ${JSON.parse(question.match(/^Passages:\n([\s\S]*?\n\])\n\nQuestion:/)[1])[0].text.slice(0, 60)} [1].`,
};

http
  .createServer(async (request, response) => {
    const body = await readBody(request);
    if (request.headers.authorization !== "Bearer pretend-key-123456") return reply(response, 401, { error: { message: "Wrong key" } });
    if (request.url === "/v1/models") return reply(response, 200, { data: [...Object.keys(answers), "test-embed"].map((id) => ({ id, object: "model" })) });
    if (request.url === "/v1/embeddings") {
      // Texts that share words get similar numbers.
      const data = body.input.map((text, index) => {
        const embedding = Array(768).fill(0.001);
        for (const word of text.toLowerCase().match(/[a-z]{4,}/g) ?? []) embedding[createHash("md5").update(word).digest().readUInt16BE() % 768] += 1;
        return { index, embedding, object: "embedding" };
      });
      return reply(response, 200, { data, usage: { prompt_tokens: 5, total_tokens: 5 } });
    }

    const text = answers[body.model](body.messages.at(-1).content);
    response.writeHead(200, { "content-type": "text/event-stream" });
    const send = (choices, more) => response.write(`data: ${JSON.stringify({ id: "1", object: "chat.completion.chunk", created: 1, model: body.model, choices, ...more })}\n\n`);
    for (const piece of text.match(/[\s\S]{1,20}/g)) send([{ index: 0, delta: { role: "assistant", content: piece }, finish_reason: null }]);
    send([{ index: 0, delta: {}, finish_reason: "stop" }]);
    send([], { usage: { prompt_tokens: 11, completion_tokens: 42, total_tokens: 53 } });
    response.end("data: [DONE]\n\n");
  })
  .listen(3009, "127.0.0.1");
