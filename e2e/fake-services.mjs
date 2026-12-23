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

function sessionFor(id) {
  const now = Math.floor(Date.now() / 1000);
  const user = { id, aud: "authenticated", role: "authenticated", email: "test@example.invalid", user_metadata: { full_name: "Test User" } };
  const claims = { sub: id, email: user.email, role: user.role, iat: now, exp: now + 3600, user_metadata: user.user_metadata };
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

async function handleSignIn(url, body, claims, response) {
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
    return isSameBrowser ? reply(response, 200, sessionFor(known.id)) : reply(response, 400, { message: "wrong code" });
  }
  if (url.pathname === "/auth/v1/user" && claims) return reply(response, 200, { id: claims.sub, email: claims.email });
  if (url.pathname === "/auth/v1/logout") return reply(response, 204);
  reply(response, 401, { message: "not signed in" });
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
    if (url.pathname.startsWith("/auth/")) return handleSignIn(url, body, claims, response);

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
