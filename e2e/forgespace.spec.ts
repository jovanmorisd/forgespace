import { randomUUID } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";

// Every test also fails when a page threw an error, or when the browser had to block something (see next.config.ts).
const test = base.extend<{ noSurprises: void }>({
  noSurprises: [
    async ({ page }, use) => {
      const surprises: string[] = [];
      page.on("pageerror", (error) => surprises.push(error.message));
      page.on("console", (message) => {
        if (/content security policy/i.test(message.text())) surprises.push(message.text());
      });
      await use();
      expect(surprises).toEqual([]);
    },
    { auto: true },
  ],
});

// ─── Steps that several tests need ────────────────────────────────────────

async function signIn(page: Page) {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Test User" })).toBeVisible();
}

// Opens the round button in the dock, checks whose account it is, and leaves the list open.
async function openProfile(page: Page, email: string) {
  await page.getByRole("button", { name: "Your profile" }).click();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
}

async function expectSignedIn(page: Page, email: string) {
  await expect(page).toHaveURL("/dashboard");
  await openProfile(page, email);
  await page.keyboard.press("Escape");
  await expect(page.getByText(email, { exact: true })).toBeHidden();
}

async function fillIn(page: Page, email: string, password: string, button: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: button }).click();
}

// The newest email our pretend Supabase sent to this address. "link" is what our own email texts link to.
async function readEmail(page: Page, email: string) {
  const sent = await (await page.request.get(`http://127.0.0.1:54321/auth/v1/test-mailbox?email=${email}`)).json();
  return sent && { code: sent.code as string, link: `/auth/confirm?token_hash=${sent.token_hash}&type=${sent.type}` };
}

// Creates an account with email and password, and ends on the dashboard.
async function createAccount(page: Page, password: string) {
  const email = `${randomUUID()}@example.invalid`;
  await page.goto("/sign-up");
  await fillIn(page, email, password, "Create account");
  await expect(page.getByRole("status")).toContainText(`We've sent an email to ${email}`);
  await page.goto((await readEmail(page, email)).link);
  await page.getByRole("button", { name: "Yes, that was me" }).click();
  await expectSignedIn(page, email);
  return email;
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Your profile" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
}

async function connectKey(page: Page) {
  await page.goto("/dashboard/keys");
  await page.getByRole("button", { name: "Connect a key" }).click();
  await page.getByLabel("Provider").selectOption("openai-compatible");
  await page.getByLabel("Server address").fill("https://pretend-ai.example/v1");
  await page.getByLabel("API key").fill("pretend-key-123456");
  await page.getByRole("button", { name: "Test and save" }).click();
  await expect(page.getByText("Saved. The server accepted this key.")).toBeVisible();
}

// Creates a project, opens it, and returns its address.
async function createProject(page: Page, name: string) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("button", { name: "Create project" }).click(); // opens the new project
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  return page.url();
}

// The smallest PDF that has pages with text on them.
function makePdf(pages: string[]) {
  const parts = ["<</Type/Catalog/Pages 2 0 R>>", `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}]>>`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  for (const text of pages) {
    const drawing = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
    parts.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 3 0 R>>>>/Contents ${parts.length + 2} 0 R>>`);
    parts.push(`<</Length ${drawing.length}>>stream\n${drawing}\nendstream`);
  }
  let file = "%PDF-1.4\n";
  const starts = parts.map((part, i) => {
    const start = file.length;
    file += `${i + 1} 0 obj\n${part}\nendobj\n`;
    return `${String(start).padStart(10, "0")} 00000 n \n`;
  });
  const table = `xref\n0 ${parts.length + 1}\n0000000000 65535 f \n${starts.join("")}trailer<</Size ${parts.length + 1}/Root 1 0 R>>\nstartxref\n${file.length}\n%%EOF`;
  return Buffer.from(file + table);
}

// ─── Without signing in ───────────────────────────────────────────────────

test("signed-out visitors reach only the public pages", async ({ page, request }) => {
  for (const address of ["/dashboard", "/dashboard/keys?a=1", "/new-password"]) {
    await page.goto(address);
    await expect(page, address).toHaveURL("/sign-in");
  }

  await page.goto("/there-is-nothing-here");
  await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();

  const id = "00000000-0000-4000-a000-000000000001";
  const requests = {
    "/api/chat": { chatId: id, keyId: id, model: "m", text: "hi" },
    "/api/plan": { projectId: id, keyId: id, model: "m" },
    "/api/index": { id },
  };
  for (const [address, data] of Object.entries(requests)) {
    expect((await request.post(address, { data })).status(), address).toBe(401);
  }
});

test("the home page shows its 3D scene, or a picture of it, and you can try the board", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("canvas, section img:visible").first()).toBeVisible(); // without a graphics chip you get the picture

  await page.getByRole("button", { name: 'Move "Show one recipe" to Done' }).click();
  await expect(page.getByText('"Show one recipe" is now in Done.')).toBeAttached();
  await expect(page.getByRole("button", { name: 'Move "Show one recipe" to To do' })).toBeFocused();
});

test("every page tells the browser what it may do", async ({ request }) => {
  for (const address of ["/", "/dashboard", "/api/chat", "/there-is-nothing-here"]) {
    const headers = (await request.get(address)).headers();
    expect(headers["content-security-policy"], address).toContain("default-src 'self'");
    expect(headers["content-security-policy"], address).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], address).not.toContain("unsafe-eval"); // only for development
    expect(headers["x-content-type-options"], address).toBe("nosniff");
  }
});

test("the database can be kept awake", async ({ request }) => {
  expect((await request.post("/api/keep-awake")).status()).toBe(204);
});

test.describe("before our JavaScript has loaded", () => {
  test.use({ javaScriptEnabled: false });

  test("signing in works, and the login cookies are locked", async ({ page, context }) => {
    await page.goto("/sign-in");
    await fillIn(page, "nobody@example.invalid", "wrong password", "Sign in");
    await expect(page.getByRole("alert").filter({ hasText: "Wrong email or password." })).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("nobody@example.invalid");

    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL("/dashboard");

    const cookies = (await context.cookies()).filter((cookie) => cookie.name.startsWith("sb-"));
    expect(cookies.length).toBeGreaterThan(0);
    for (const cookie of cookies) expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  });
});

// ─── Accounts with email and password ─────────────────────────────────────

test("create an account with email and password, and sign in again", async ({ page }) => {
  const password = "three random words";
  const email = `${randomUUID()}@example.invalid`;
  await page.goto("/");
  await page.getByRole("link", { name: "Create a free account" }).click();
  await fillIn(page, email, password, "Create account");
  await expect(page.getByRole("status")).toContainText(`We've sent an email to ${email}`);
  const first = await readEmail(page, email);

  // Not confirmed yet: the right password gets a new email, a wrong one learns nothing.
  await page.goto("/sign-in");
  await fillIn(page, email, "a wrong password", "Sign in");
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  expect(await readEmail(page, email)).toEqual(first);
  await fillIn(page, email, password, "Sign in");
  await expect(page.getByText("Please confirm your email first")).toBeVisible();
  const second = await readEmail(page, email);
  expect(second.link).not.toBe(first.link);

  await page.goto(second.link);
  await expect(page.getByRole("button", { name: "Your profile" })).toHaveCount(0); // opening the link alone does nothing
  await page.getByRole("button", { name: "Yes, that was me" }).click();
  await expect(page.getByRole("heading", { name: "Welcome", exact: true })).toBeVisible();

  await page.goto("/sign-in");
  await expect(page).toHaveURL("/dashboard"); // already signed in
  await signOut(page);

  await page.goto(second.link);
  await page.getByRole("button", { name: "Yes, that was me" }).click();
  await expect(page.getByText("This link is too old, or it was already used.")).toBeVisible();

  await page.goto("/sign-in");
  await fillIn(page, email.toUpperCase(), password, "Sign in");
  await expectSignedIn(page, email);
});

test("a forgotten password can be replaced, and only with a link from the email", async ({ page }) => {
  const email = await createAccount(page, "the old password");
  await signOut(page);
  await page.goto("/sign-in");
  await fillIn(page, email, "the old password", "Sign in");
  await expectSignedIn(page, email);
  await page.goto("/new-password"); // signed in, but not with a link
  await expect(page).toHaveURL("/forgot-password");

  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("status")).toHaveText(`If ${email} has an account here, an email with a link is on its way.`);

  await page.goto((await readEmail(page, email)).link);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(`For ${email}.`)).toBeVisible();
  await page.getByLabel("New password").fill("the old password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("That's already your password.")).toBeVisible();
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expectSignedIn(page, email);
  await signOut(page);

  await page.goto("/sign-in");
  await fillIn(page, email, "the old password", "Sign in");
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await fillIn(page, email, "a brand new password", "Sign in");
  await expectSignedIn(page, email);
});

test("strangers can't find out who has an account", async ({ page, browser }) => {
  const email = await createAccount(page, "three random words");
  const stranger = await (await browser.newContext()).newPage();
  const nobody = `${randomUUID()}@example.invalid`;

  for (const [address, button] of [["/sign-up", "Create account"], ["/forgot-password", "Send me a link"]]) {
    const answers = [];
    for (const typed of [email, nobody]) {
      await stranger.goto(address);
      await stranger.getByLabel("Email", { exact: true }).fill(typed);
      if (address === "/sign-up") await stranger.getByLabel("Password", { exact: true }).fill("some other password");
      await stranger.getByRole("button", { name: button }).click();
      answers.push((await stranger.getByRole("status").innerText()).replace(typed, "…"));
    }
    expect(answers[0], address).toBe(answers[1]);
  }
  expect(await readEmail(page, email)).toMatchObject({ link: expect.stringContaining("type=recovery") }); // and no second sign-up
});

test("the links in Supabase's standard emails work too", async ({ page }) => {
  const email = await createAccount(page, "three random words");
  await signOut(page);
  await page.goto("/forgot-password");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("status")).toBeVisible();

  const { code } = await readEmail(page, email);
  await page.goto(`/auth/callback?code=${code}`);
  await expect(page).toHaveURL("/new-password");
  await expect(page.getByText(`For ${email}.`)).toBeVisible();

  await page.goto(`/auth/callback?code=${code}`); // used up
  await expect(page.getByRole("heading", { name: "Sign-in didn't work" })).toBeVisible();
});

// ─── The main things people do ────────────────────────────────────────────

test("from an idea to a board", async ({ page }) => {
  await signIn(page);
  await connectKey(page);
  await createProject(page, "Recipe app");

  await page.getByRole("button", { name: "Make a plan" }).click();
  const form = page.getByRole("dialog", { name: "Make a plan" });
  await form.getByRole("combobox", { name: "Model" }).fill("test-planner");
  await form.getByRole("button", { name: "Make a plan" }).click();
  await page.getByRole("button", { name: "Approve and put on the board" }).click();
  await expect(page.getByText("0 of 2 tasks done.")).toBeVisible(); // approving opens the board

  await page.getByRole("button", { name: 'Move "Create the project" to Done' }).click();
  await expect(page.getByText('"Create the project" is now in Done.')).toBeAttached();
  await page.reload();
  await expect(page.getByRole("button", { name: 'Move "Create the project" to To do' })).toBeVisible();
});

test("a question about a PDF is answered with the page", async ({ page }) => {
  await signIn(page);
  await connectKey(page);
  const project = await createProject(page, "Coffee machine");

  await page.goto(`${project}/documents`);
  await page.getByRole("button", { name: "Add a PDF" }).click();
  await page.getByLabel("PDF file").setInputFiles({
    name: "manual.pdf",
    mimeType: "application/pdf",
    buffer: makePdf(["Switch the machine on with the green button.", "Descale the machine every three months with vinegar."]),
  });
  await page.getByRole("combobox", { name: "Model" }).fill("test-embed");
  await page.getByRole("button", { name: "Add document" }).click();
  await expect(page.getByText("Ready: all 2 pieces indexed")).toBeVisible();

  await page.getByRole("button", { name: "Ask your documents" }).click();
  await expect(page.getByRole("heading", { name: "Ask your documents" })).toBeVisible();
  await page.getByRole("combobox", { name: "Model" }).fill("test-reader");
  await page.getByLabel("Your message").fill("How do I descale the machine with vinegar?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("The manual says: Descale the machine")).toBeVisible();
  await expect(page.getByText("[1] manual.pdf, page 2")).toBeVisible();
});

test("the code of GitHub repos can be read next to the plan", async ({ page }) => {
  const version = "c0de".repeat(10);
  const files: Record<string, string> = {
    "README.md": "# Tool library\n",
    "app/[id]/page.tsx": "// The page of one tool\nexport default function Tool() {\n  return <img src=x onerror=alert(1)>;\n}\n",
    "logo.png": "\u0089PNG\0",
  };
  const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "X-RateLimit-Remaining, X-RateLimit-Reset" };
  await page.route("https://api.github.com/**", (route) =>
    /^https:\/\/api\.github\.com\/repos\/asha\/tool-(library|robot)\/git\/trees\/HEAD\?recursive=1$/.test(route.request().url())
      ? route.fulfill({ headers, json: { sha: version, truncated: false, tree: Object.entries(files).map(([path, text]) => ({ path, type: "blob", size: text.length })) } })
      : route.fulfill({ headers, status: 404, json: {} }),
  );
  await page.route("https://raw.githubusercontent.com/**", (route) => {
    const [, , , asked, ...path] = decodeURIComponent(new URL(route.request().url()).pathname).split("/");
    return route.fulfill(asked === version ? { headers, body: files[path.join("/")] } : { headers, status: 404 });
  });

  await signIn(page);
  await createProject(page, "Tool library");
  await page.getByRole("link", { name: "Code" }).click();
  const link = page.getByLabel("Link of your GitHub repo");
  const importRepo = async (address: string) => {
    await link.fill(address);
    await page.getByRole("button", { name: "Import", exact: true }).click();
  };
  await importRepo("https://example.com/asha/tool-library");
  await expect(page.getByText("Paste the link of a GitHub repo")).toBeVisible();
  await importRepo("https://github.com/asha/typo");
  await expect(page.getByText("GitHub can't find this.")).toBeVisible();
  await importRepo("https://github.com/asha/tool-library.git");

  await expect(page.getByRole("heading", { name: "README.md" })).toBeVisible(); // the first thing you see
  await page.getByRole("button", { name: "app", exact: true }).click();
  await page.getByRole("button", { name: "[id]" }).click();
  await page.getByRole("button", { name: "page.tsx" }).click();
  const code = page.getByRole("region", { name: "Code" });
  await expect(code.getByRole("listitem")).toHaveCount(4);
  await expect(code.getByText("<img src=x onerror=alert(1)>")).toBeVisible(); // shown as text, not as a picture
  await expect(code.locator("img")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { name: "app / [id] / page.tsx" })).toBeVisible();
  await page.getByLabel("Find a file").fill("LOGO");
  await page.getByRole("button", { name: "logo.png" }).click();
  await expect(page.getByText("This file isn't text")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "app / [id] / page.tsx" })).toBeVisible();

  // A second repo: it opens at once, and you can go back to the first.
  await page.getByRole("button", { name: "Import another repo" }).click();
  await importRepo("https://github.com/Asha/Tool-Library");
  await expect(page.getByText("GitHub can't find this.")).toBeVisible(); // our pretend GitHub is strict about capital letters
  await importRepo("https://github.com/asha/tool-library");
  await expect(page.getByText("This repo is already in your project.")).toBeVisible();
  await importRepo("https://github.com/asha/tool-robot");
  await expect(page.getByRole("link", { name: "asha/tool-robot" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "README.md" })).toBeVisible();
  await page.getByRole("button", { name: "asha/tool-library" }).click();
  await expect(page.getByRole("link", { name: "asha/tool-library" })).toBeVisible();

  for (const [removed, next] of [["asha/tool-library", page.getByRole("link", { name: "asha/tool-robot" })], ["asha/tool-robot", link]] as const) {
    await page.getByRole("button", { name: "Remove this repo" }).click();
    const question = page.getByRole("dialog", { name: `Remove ${removed}?` });
    await question.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(question).toBeHidden();
    await expect(next).toBeVisible();
  }
});

test("an AI answer can't put pictures or code on the page", async ({ page }) => {
  const addresses: string[] = [];
  page.on("request", (request) => addresses.push(request.url()));
  await signIn(page);
  await connectKey(page);

  await page.goto("/dashboard/chat");
  await page.getByRole("button", { name: "New chat" }).click();
  await page.getByRole("combobox", { name: "Model" }).fill("test-chat");
  await page.getByLabel("Your message").fill("Hi");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("11 tokens in")).toBeVisible();

  await expect(page.getByRole("log").locator("img, script")).toHaveCount(0);
  await expect(page.getByRole("log").locator("strong", { hasText: "all" })).toBeVisible();
  expect(addresses.filter((address) => address.includes("attacker"))).toEqual([]);
});

test("the name you choose stays, also after signing in again", async ({ page }) => {
  const email = await createAccount(page, "three random words");
  await openProfile(page, email);
  await page.getByRole("button", { name: "Edit my details" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("  Asha  ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Asha", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await signOut(page);
  await page.goto("/sign-in");
  await fillIn(page, email, "three random words", "Sign in");
  await expect(page.getByRole("heading", { name: "Welcome, Asha", exact: true })).toBeVisible();
});

test("the dock leads to every page, and only the projects page has no window", async ({ page }) => {
  await signIn(page);
  const dock = page.getByRole("navigation", { name: "ForgeSpace" });
  for (const [name, heading, shadow] of [["AI keys", "AI keys", /px/], ["Usage", "Usage", /px/], ["Projects", /^Welcome/, "none"], ["Chat", "Chat", /px/]] as const) {
    await dock.getByRole("link", { name }).hover();
    await expect(dock.locator("b", { hasText: name })).toHaveCSS("opacity", "1");
    await dock.getByRole("link", { name }).click();
    await expect(dock.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByRole("main")).toHaveCSS("box-shadow", shadow); // Next.js keeps the last page hidden in the document
  }
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  await dock.getByRole("button", { name: "Switch between light and dark mode" }).click();
  await expect(html).toHaveAttribute("data-theme", before === "dark" ? "light" : "dark");
  await dock.getByRole("button", { name: "Your profile" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeInViewport({ ratio: 1 }); // the list opens above the dock
});

test("the background you choose stays on this device", async ({ page }) => {
  await createAccount(page, "a good long password");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-backdrop", "forge");

  await page.getByRole("button", { name: "Your profile" }).click();
  await page.getByRole("button", { name: "Appearance" }).click();
  const dialog = page.getByRole("dialog", { name: "Appearance" });
  await expect(dialog.getByRole("radio", { name: "Forge" })).toBeChecked();
  await dialog.getByText("Valley", { exact: true }).click();
  await expect(html).toHaveAttribute("data-backdrop", "valley");
  await dialog.getByRole("checkbox", { name: "Let it move" }).uncheck();
  await page.keyboard.press("Escape");

  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome" })).toBeVisible();
  await expect(html).toHaveAttribute("data-backdrop", "valley");
  await expect(html).toHaveAttribute("data-moves", "no");
  await page.evaluate(() => localStorage.setItem("backdrop", "something old")); // a background we don't have anymore
  await page.reload();
  await expect(html).toHaveAttribute("data-backdrop", "forge");
});

test("a project is changed and deleted with its three dots", async ({ page }) => {
  await signIn(page);
  await createProject(page, "Old name");
  const dots = (name: string) => page.getByRole("button", { name: `More for ${name}` });

  await dots("Old name").click();
  await page.getByRole("button", { name: "Edit name and description" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("New name");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "New name", level: 1 })).toBeVisible();

  // Both pages have these three dots, and Next.js keeps the page you left hidden in the background. So wait for the new one.
  await page.getByRole("link", { name: "Projects" }).click();
  await expect(page.getByRole("heading", { name: "Your projects" })).toBeVisible();
  await dots("New name").click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(dots("New name")).toBeFocused(); // keyboard users go on where they were
  await page.getByRole("link", { name: "New name" }).click();
  await expect(page.getByRole("heading", { name: "New name", level: 1 })).toBeVisible();

  await dots("New name").click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByText("No projects yet.")).toBeVisible();
});

test("someone else's project looks like it doesn't exist", async ({ page, browser }) => {
  await signIn(page);
  const project = await createProject(page, "Secret idea");

  const stranger = await (await browser.newContext()).newPage();
  await signIn(stranger);
  await expect(stranger.getByText("Secret idea")).toHaveCount(0);
  for (const address of [project, `${project}/board`, `${project}/documents`, `${project}/code`]) {
    await stranger.goto(address);
    await expect(stranger.getByRole("heading", { name: "This page doesn't exist" }), address).toBeVisible();
  }
});

test("deleting your account signs you out for good", async ({ page }) => {
  await signIn(page);
  await openProfile(page, "test@example.invalid");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete my account?" });
  await dialog.getByRole("button", { name: "Delete my account" }).click(); // without typing anything
  await expect(dialog.getByText("Type DELETE in capital letters to confirm.")).toBeVisible();
  await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/sign-in");
});
