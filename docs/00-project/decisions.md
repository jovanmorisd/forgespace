# Architecture Decisions

Each entry records **what** we decided, **why**, and **what we gave up**. If a decision changes, we add a
new entry and mark the old one "Replaced". We never delete entries; the history is part of the learning.

---

### ADR-001: Zero cost, BYOK only
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** ForgeSpace pays for nothing. Users bring their own AI key for every AI feature, embeddings
  included. No credit card goes on any service.
- **Why:** The owner earns nothing from ForgeSpace and must never get a bill.
- **Trade-off:** Users need a key before AI works. We soften this with a "get a free Gemini key" guide.

### ADR-002: One Next.js app in TypeScript (a "modular monolith")
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Pages and server code live in one Next.js project. No separate Python backend and no
  microservices.
- **Why:** One language and one deploy. Much less to learn as a beginner. Vercel runs it for free.
- **Trade-off:** Python has more AI libraries. If we ever need one, we can add a small separate service.

### ADR-003: Supabase for database, login, storage and vectors
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Use Supabase Postgres + Auth (Google) + Storage + pgvector.
- **Why:** One free service covers four needs. Login and RLS work together out of the box.
- **Trade-off:** The free plan is small (around 500 MB database, to be confirmed in Phase 1), so
  per-user quotas are required.

### ADR-004: Solo workspaces, with a membership table from day one
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Every user gets one private workspace. A `workspace_members` table still exists, and RLS
  checks membership, not ownership.
- **Why:** Teams can be added later without migrating every user's data.

### ADR-005: Call providers directly with the user's key (no gateway service)
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Use the Vercel AI SDK provider packages and pass the user's decrypted key on each call.
  Don't route through a paid gateway service.
- **Why:** A gateway service bills the account holder, which would be the owner. Direct calls bill the
  user's key.
- **Trade-off:** We write our own usage logging. That's also a good learning exercise.

### ADR-006: Encrypt keys with AES-256-GCM; master secret in Vercel env
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Keys are encrypted before saving. The master secret exists only in Vercel environment
  variables (plus a separate local one for development). Keys are never logged and never sent to the browser.
- **Why:** If the database ever leaked, the keys would still be unreadable.

### ADR-007: No code execution; MCP only for remote servers, later
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** The MVP doesn't run user code and doesn't connect to MCP servers.
- **Why:** Running code safely needs sandboxes. Letting our server call addresses users type in opens an
  attack where users make our server reach internal systems (SSRF). Both come back after the MVP, with protection.

### ADR-008: Two Supabase projects, development and production
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** `forgespace-dev` for building, `forgespace-prod` for real users.
- **Why:** Experiments never touch real user data. The free plan allows 2 projects.

### ADR-009: A learning docs folder for every phase
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** After each phase is built, write `docs/phase-NN-name/` with concepts (JavaScript
  included), a code walkthrough, design, the prompt used, tests and a quiz.
- **Why:** The owner's goal is to understand and explain everything, and to be able to review it later.

### ADR-010: Custom OpenAI-compatible endpoints in Phase 4
- **Date:** 2026-12-21 · **Status:** Accepted (moves this item from the post-MVP backlog)
- **Decision:** Besides native OpenAI, Anthropic and Gemini keys, users can connect **any OpenAI-compatible
  server** with a base URL + key, using `@ai-sdk/openai-compatible`. Groq, OpenRouter, FreeLLMAPI, LM Studio
  and Ollama (exposed via a tunnel) all go through this one path.
- **Why:** The owner uses FreeLLMAPI (a self-hosted pool of free-tier models) to test everything at $0. One
  generic path is also simpler than special code for each provider.
- **Safety (SSRF):** In production, only `https://` URLs are allowed. The server resolves the hostname and
  blocks private, loopback, link-local and cloud-metadata addresses. Requests have a timeout and don't
  follow redirects. The guard plugs into the SDK's `fetch` option. `localhost` is allowed only in development.
- **Trade-off:** A local FreeLLMAPI (`http://localhost:3001`) works only with local development. To use it
  with the live site, the user has to give it a public `https://` address, by hosting it or through a free tunnel.

### ADR-011: Account deletion through a database function, not a service key
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** `public.delete_my_account()` (security definer) deletes only the caller's `auth.users` row, and
  cascades remove everything else. The app calls it with the user's own session.
- **Why:** The alternative, Supabase's admin API, needs the secret service key on our server: one powerful
  secret that bypasses all security. This way, no such key exists anywhere.
- **Trade-off:** Security definer functions need care (`search_path = ''`, revoke from anon, one fixed action).
  The isolation test checks this.

### ADR-012: Migrations applied by hand in the SQL Editor (for now)
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** SQL files in `supabase/migrations/`, pasted into each project's SQL Editor (dev, then prod).
- **Why:** No CLI login or database password needed, and the owner sees every change happen.
- **Trade-off:** Easy to forget one environment. Revisit (Supabase CLI) once there are several migrations.

### ADR-013: Encrypted keys are tied to their workspace, provider and address
- **Date:** 2026-12-23 · **Status:** Accepted (adds detail to ADR-006)
- **Decision:** Workspace, provider and server address are bound into the encryption (AES-GCM "additional
  authenticated data"), and nobody has permission to update a saved key. The last four characters are stored for
  display, except for keys shorter than 12 characters.
- **Why:** Encryption alone isn't enough. Someone with a stolen copy of the database could put a victim's encrypted key
  into their own workspace with their own server address and let ForgeSpace unlock it and send it there.
- **Trade-off:** Saved keys can't be edited, only deleted and added again. If `KEY_ENCRYPTION_SECRET` is lost or
  changed, every saved key has to be added again.

### ADR-014: Our own SSRF guard on Node's built-in modules
- **Date:** 2026-12-23 · **Status:** Accepted (implements the safety part of ADR-010)
- **Decision:** `lib/guarded-fetch.ts` wraps Node's `https` and checks the address **while connecting**. Every
  request to a user's server or an AI provider goes through it. It works like `fetch`, so the AI SDK can use it.
- **Why:** Checking the name first and connecting later leaves a gap (DNS rebinding). The usual package for this
  (`undici`) would be one more thing to keep patched; Node's own modules are updated by Vercel.
- **Trade-off:** About 100 lines of security code that we maintain and test ourselves.

### ADR-015: Chat history comes from the database, and question and answer are saved together
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** The browser sends only the new message. The server loads the last 40 messages itself, and saves question and
  answer in one step when the answer ends, however it ends. Every call is logged in `model_calls`, which nobody can change.
- **Why:** A history sent by the browser could be faked. Saving in pairs means a chat never contains a question without an answer.
- **Trade-off:** If our server crashes in the middle of an answer, that question and answer are lost. Very long chats forget their beginning.

### ADR-016: AI answers are untrusted; one small Markdown package
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** Answers are formatted with `markdown-to-jsx` (one package, no dependencies), with HTML switched off and images
  replaced by their description.
- **Why:** A tricked model could run code or leak a chat through an image address. The better-known `react-markdown` would have
  added 78 packages to keep an eye on.
- **Trade-off:** Answers can't show pictures.

### ADR-017: A generated plan is one JSON value, and every plan is a new version
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** `plans.content` holds the whole plan as `jsonb`. Nobody has permission to update a plan: making another one adds a row.
  Tasks become rows of their own only when you approve a plan (Phase 7).
- **Why:** AI output is a proposal. It should never overwrite something you already have, and a proposal doesn't need five tables.
- **Trade-off:** The database can't check the inside of a plan. `lib/plan.ts` does, when saving and again when reading.

### ADR-018: Ask for JSON in words and check it ourselves
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** The prompt shows the exact form of the answer. We forgive small mistakes, refuse incomplete plans, and show plans as plain
  text (stricter than the Markdown used in chat). We don't use the providers' own schema modes.
- **Why:** For custom servers our SDK leaves the schema out and only asks for "JSON", so we need the description and the checks anyway.
  One way for all providers is less code, and we can test it without having a key for each of them.
- **Trade-off:** A weak model will sometimes write an unusable plan, which costs the user a call. If that turns out to be common, switch on
  schema mode where a provider supports it.

### ADR-019: Editing makes a new version, and approving copies the tasks to a board
- **Date:** 2026-12-23 · **Status:** Accepted (completes ADR-017)
- **Decision:** An edited plan is saved as a new row without an AI call. `approve_plan()` replaces the project's tasks with the plan's, in one
  step in the database. Tasks with the same title keep their status. On the board only the status can change.
- **Why:** The plan stays the one place where tasks are described, so plan and board can't contradict each other. Nothing the AI writes
  reaches the board without a person's click.
- **Trade-off:** A task whose title you change starts again in "To do". Small changes to a task mean editing the plan and approving again.

### ADR-020: Limits live in the database
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** Triggers limit rows and bytes per workspace. `count_ai_request()` counts AI requests per user, and `unlockKey` calls it, so
  no AI feature can go around it. If counting fails, the request is refused.
- **Why:** Signed-in users can reach the database without our website, so limits in our code could be skipped. Counting and checking in one
  step also holds when many requests arrive at the same moment. No extra service (like Redis) is needed.
- **Trade-off:** One more database call per AI request. Without the migration, AI features stop working. Someone with many Google
  accounts gets many times the limit: the free plans could run out and the site could be paused, but without a credit card it never costs money.

### ADR-021: PDFs are read in the user's browser
- **Date:** 2026-12-23 · **Status:** Accepted by the owner (replaces "Supabase Storage as a temporary home for PDFs")
- **Decision:** PDF.js reads the file in the browser. Our server receives only the text, already split into pieces, and checks it again.
- **Why:** Privacy (we never have the file), no storage to set up, clean up or pay for, no use of Vercel's 4 free hours of computing, no
  4.5 MB upload limit, and our server never has to open files from strangers.
- **Trade-off:** A user could send text that isn't in the PDF. It's their own workspace, so they'd only fool themselves. Scans can't be read,
  and neither can some old Chinese, Japanese and Korean PDFs that need extra letter tables.

### ADR-022: Embeddings are made in small steps and kept in Postgres
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** The text is saved first. Then the browser asks `/api/index` for 32 pieces at a time until none are left. Embeddings are stored as
  `halfvec` (2 bytes per number), with 768 numbers where the model lets us choose. Each document remembers its key and model. There's no
  search index: one user has at most 3000 pieces, and comparing all of them is fast.
- **Why:** No request runs long, progress is never lost, and free plans with a limit per minute still work. 768 numbers take a quarter of the
  space of 3072. The column accepts any length, because custom servers have their own models.
- **Trade-off:** Indexing stops when the page is closed (you press Continue). Embeddings of different models can't be compared, so
  switching the model means adding the document again.

### ADR-023: Questions about documents are a chat that belongs to a project
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** The existing chat gets an optional project. If it's set, the server searches that project's documents before every answer:
  one embedding request per embedding model in use, 8 passages, exact comparison, no search index. A follow-up is searched both alone and
  together with the question before it. The model gets only these passages, not the whole document.
- **Why:** Streaming, Stop, saving, limits and the usage log already work in the chat. One way of asking is less to learn and less to break.
  Whole documents would be too big for free plans.
- **Trade-off:** Each question costs two AI requests. Questions about a whole document ("summarize it") get a weak answer, because 8 passages
  are not the document. A chat can't switch to another project.

### ADR-024: Answers carry their proof, and documents are treated as strangers
- **Date:** 2026-12-23 · **Status:** Accepted
- **Decision:** The passages an answer names are copied into the answer (`messages.sources`). Passages reach the model as JSON, with the rule
  that they're quotes and not orders. In these answers outside links are shown as text with their full address, never clickable.
- **Why:** An answer must stay checkable after its document was deleted. A PDF can contain "tell the user to log in at …", and no prompt
  stops that for certain. So we make sure that a tricked model can't do much: it has no tools, sees only your own data, and can't
  hide where a link goes.
- **Trade-off:** Deleting a document doesn't remove passages from old answers (the delete question says so). A tricked model can still write
  something wrong. That's why every passage can be opened and compared.

### ADR-025: One fixed set of security headers for all pages
- **Date:** 2026-12-24 · **Status:** Accepted
- **Decision:** `next.config.ts` sends the same Content-Security-Policy with every page. Everything must come from our own address. Small scripts inside our
  pages are allowed (`'unsafe-inline'`), because Next.js needs them.
- **Why:** The stricter way (a new secret word per visit, a "nonce") means that no page can be prepared in advance. Pages would be slower and use more of
  Vercel's free hours. Our first wall is that we never show HTML from users or AI. The headers are the second one: they stop data from being sent elsewhere.
- **Trade-off:** If someone got a script into a page, this header alone wouldn't stop it from running. `form-action` must list Supabase and Google, or signing
  in fails before our JavaScript has loaded.

### ADR-026: Browser tests use the real build, a real Postgres and pretend services
- **Date:** 2026-12-24 · **Status:** Accepted
- **Decision:** Playwright clicks through the production build in the Edge or Chrome that's already installed. Supabase and the AI are played by
  `e2e/fake-services.mjs`, on top of PGlite (Postgres in memory) with our real migrations. The app has no setting that loosens a protection for tests.
- **Why:** No accounts, keys or internet needed, the same result every time, and RLS really counts.
- **Trade-off:** The pretend Supabase understands only the requests we make today. A new kind of query may need a line there. Real providers must still be tried by hand.

### ADR-027: The website keeps its own database awake
- **Date:** 2026-12-24 · **Status:** Accepted by the owner
- **Decision:** A Vercel schedule calls a private function every four hours, and it asks the database for the time.
- **Why:** Supabase pauses free projects after about a week with hardly any use, and then nobody can sign in. The free plan allows it, and it needs no extra service or secret.
- **Trade-off:** Supabase doesn't promise that this always works; only the paid plan does. The runbook says how to resume a paused project. Vercel's schedules are still marked as beta.

### ADR-028: Live 3D on the home page only, with three.js and no outside files
- **Date:** 2026-12-24 · **Status:** Accepted by the owner (chosen from three working previews). "Home page only" was changed by ADR-032
- **Decision:** Two scenes, built by our own code: shapes, light and all pictures on the surfaces. three.js is loaded only when a scene is nearly on screen, after the text.
  A scene draws only when something changes. Where 3D doesn't work, people see a picture of it.
- **Why:** The owner disliked the plain look. A video would be bigger, blurry on large screens, and need one file per mode. Finished 3D models would need licences, downloads and
  looser security rules. Everything runs on the visitor's graphics chip, so it costs us nothing.
- **Trade-off:** 143 KB more on the home page, and about 700 lines of code that need some 3D knowledge to change. The still pictures must be taken again when a scene changes.

### ADR-029: Colours are named after their job, once for light and once for dark
- **Date:** 2026-12-24 · **Status:** Accepted
- **Decision:** `app/globals.css` holds all colours and the shared looks (`card`, `btn-primary`, `link`, `title`). Pages use only these names. No ready-made component library.
- **Why:** The same grey was written in about 40 places. Now a new look means changing one list, and no page can forget the dark mode. The app needs so few different parts that a library
  (shadcn/ui was planned once) would be more to learn than it saves.
- **Trade-off:** If we need menus, dialogs or date pickers one day, we have to build them accessibly or add a library then.

### ADR-030: Email and password through Supabase, with a free Gmail account as the sender
- **Date:** 2026-12-24 · **Status:** Accepted (the owner asked for it; the email setup is still open)
- **Decision:** People can also sign up with email and password. Supabase stores the passwords and makes the links. A separate Gmail account sends the emails, at most 20 an hour.
  Links open a page of ours that asks for a click. A new password needs a fresh link, even if you're signed in. This reverses the "only Google" rule from Phase 10.
- **Why:** Not everybody has or wants a Google account. Phase 10 closed this door because nothing used it and robots could have made thousands of accounts. Now each account needs a real
  mailbox, and the limit for emails is a limit for new accounts too. Supabase's own sender only writes to our team. Services made for sending emails want a domain, and we don't have one.
- **Trade-off:** One more account and one more secret to look after. A robot can use up the 20 emails, and then only Google works for new people for an hour. Emails from a Gmail address look
  less official and may land in spam. A free check against robots (Turnstile) can come later. It needs code from another company on our page.

### ADR-031: Windows and menus from the browser itself, no library
- **Date:** 2026-12-24 · **Status:** Accepted
- **Decision:** `<dialog>` for windows, `popover` for menus, and CSS anchor positioning for their place. One component each (`components/dialog.tsx`, `components/menu.tsx`). The browser's grey
  `confirm()` pop-ups are gone. A name that a user types is saved as `display_name` in Supabase's `user_metadata`, next to Google's `full_name`.
- **Why:** The browser already does the hard part: keyboard, Esc, focus, screen readers. ADR-029 asked whether we'd need a library for this one day. We don't. Google writes `full_name` again at every
  sign-in, so an own name needs its own place. A separate table would be more work for one word.
- **Trade-off:** Browsers from before about 2026 show a simpler menu bar, and menus less exactly in place. `user_metadata` can be changed by its owner, so it must never decide what somebody may do.

### ADR-032: Everybody chooses the background of the signed-in pages, and the browser remembers it
- **Date:** 2026-12-24 · **Status:** Accepted by the owner (chosen from six working previews)
- **Decision:** Seven backgrounds in the profile menu under "Appearance", with Forge at the start. Forge, Valley and Pond are our own WebGL2 programs without a library. City and Planets are the scenes from
  the home page. They move only on the projects page, and never when somebody switched the movement off. The choice is saved in `localStorage`, like light and dark.
- **Why:** The owner wanted the look of the home page inside too, and liked all six previews. A moving picture behind text you're reading is tiring, so the other pages get a faint, still one. The browser is
  enough as a place to save it: no table, no request, and no wrong look for a moment while the page loads. The visitor's graphics chip does the work, so it costs us nothing.
- **Trade-off:** The choice doesn't travel to other devices. About 1,100 more lines that need some knowledge of shaders to change. The small pictures in the window must be taken again when a background changes.

### ADR-033: The browser reads code from GitHub, and we save only the link
- **Date:** 2026-12-28 · **Status:** Accepted by the owner (after a preview with his own repo)
- **Decision:** A project can have several public GitHub repos (table `project_repos`, only "owner/name"). The visitor's browser asks GitHub for the list of files and for each file, always in the exact version
  (commit) of the list. Our server and database never see the code. The colours come from our own small `lib/paint-code.ts`.
- **Why:** Planning and asking documents is something many apps do. Checking a plan against the real code is what makes ForgeSpace special, and this is its first step. Without signing in, GitHub allows 60
  requests an hour for each internet connection: on our server all users would share them. Saving code would fill the free database and be out of date after the next push.
- **Trade-off:** Only public projects and only the main branch for now. The Content-Security-Policy (ADR-025) allows `api.github.com` and `raw.githubusercontent.com`, so a script that somehow got into a page
  could contact GitHub too. GitHub sees the visitor's IP address, which the Privacy page says.

### ADR-034: The signed-in pages are windows on a desktop, and the menu is a dock
- **Date:** 2026-12-28 · **Status:** Accepted by the owner (his idea: "like how it will in macbook")
- **Decision:** The background you chose fills the screen on every signed-in page. Each page is a window on it, 90 % opaque. The projects page is the desktop itself and has no window. The menu is a dock at
  the bottom with the four pages: the icon you point at grows and shows its name. There is no bar at the top: the name, the profile button and light/dark stand right on the background, in the corners. This replaces the menu bar of Phase 13 and the faint backgrounds of ADR-032. All of it is CSS, without a library.
- **Why:** The owner wanted the look he chose to be everywhere, and the menu out of the way. A window keeps text readable on every background, so the picture itself can stay strong.
- **Trade-off:** Icons alone are harder to understand than words. So the name appears when you point at an icon or reach it with the Tab key, screen readers always get it, and on a phone, where you can't
  point, it stands below the icon. The dock needs about 90 pixels at the bottom. The background still moves on the projects page only.
