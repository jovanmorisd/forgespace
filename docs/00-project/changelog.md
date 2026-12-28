# Changelog

Newest first. One entry per phase or per notable change.

## 2026-12-28: Phase 16, the desktop 🔨 (not live yet)
- The menu is a **dock** at the bottom, like on a Mac: only icons, and pointing at one makes it grow and says what it is. On a phone the names stand below the icons.
- The bar at the top is gone. ForgeSpace's name stands in the corner in 3D letters, right on the background, also on the home page, Privacy and Terms. The profile button and light/dark are in the right corner.
- The background you chose is there on **every** page, in full colour. Each page lies on it like a window. Only the projects page has no window: it's the desktop (ADR-034).
- No new packages, no migration. Browser tests: 18 → 19.

## 2026-12-28: Phase 15, see the code 🔨 (not live yet)
- Every project has a **Code** page. Import public GitHub repos (one or several), and look through its files with line numbers and colours (ADR-033).
- Folders, a search, "Read it again", "Import another repo" and "Remove this repo". The open file is in the address, so refreshing and Back work.
- The browser reads the files straight from GitHub. We save only "owner/name", never the code. Privacy says so.
- Our security rules (CSP) now allow two addresses of GitHub. No new packages. **One migration**, for dev and prod: `20261230000000_project_repos.sql`. Tests: 162 → 172, browser tests: 17 → 18.

## 2026-12-28: Launch video and a small fix
- A launch video at the top of the README: one minute, with captions and music. It shows the app's real pages with a made-up project. The video lies in `public/`, because GitHub only downloads it and our own site plays it.
- The progress bar while a PDF gets indexed has ForgeSpace's blue. It was the browser's green and grey, because Tailwind's reset takes the browser's own look away.

## 2026-12-24: Phase 14, appearance (live)
- Living backgrounds on the signed-in pages. **Appearance** in the profile menu offers seven: Forge, Valley, Pond, City, Planets, Blueprint and Plain (ADR-032). All in light and dark.
- In Valley every project is a cabin, in Pond a fish. Click the water, and the fish come.
- They move on the projects page and stand still, very faint, everywhere else. "Let it move" switches all movement off.
- Your browser remembers the choice, like light and dark. Privacy says so.
- The projects page greets you without a box around the words, so you see the background.
- The planet machine draws about half as often on fast screens. It looks the same and saves battery.
- No new packages, no migration, no setup. Browser tests: 16 → 17.

## 2026-12-24: Phase 13, polish (live)
- A rounded menu bar with icons on all signed-in pages. The pill slides to the page you open.
- A round profile button at the top right: edit my details, sign out, delete my account. Deleting opens a window where you type DELETE.
- You can choose the name ForgeSpace greets you with. It stays after the next sign-in with Google.
- Three dots on projects, plans, documents, chats and keys. New projects, plans, PDFs and keys open in a window (ADR-031).
- The first plan, PDF and key open in a window too. Where nothing is yet, a dashed box says what will be there.
- Privacy, Terms, "doesn't exist" and "something went wrong" have the new design. Privacy says that you can choose a name.
- The planet machine can be seen in dark mode: its sun is a lamp now.
- Fixed: when deleting something failed, nobody told you. A new project now opens by itself.
- No new packages, no migration, no setup. Tests: 160 → 162, browser tests: 14 → 16.

## 2026-12-24: Phase 12, sign in with email and password 🔨 (pages live, emails not set up yet)
- New pages: sign in, create account, forgot password, new password. Google works as before (ADR-030).
- An account only opens after a link from an email **and** a click on our page. A new password needs such a link too.
- The same answer for addresses with and without an account.
- Private pages now send you to the sign-in page, not to the home page.
- The Privacy page says what we store for password accounts, and that Gmail sends our emails.
- Borders of input fields are easier to see on every page.
- No new packages, no migration. **Needs setup in Supabase** (dev and prod). Until then the email form says "Please use Google": see `docs/phase-12-email-sign-in/README.md`.
- Tests: 146 → 160, browser tests: 10 → 14.

## 2026-12-24: Phase 11, the 3D redesign (live)
- New home page with two live 3D scenes: a paper city that grows out of a drawing, and a brass planet machine (ADR-028). Both in light and dark.
- One style on every page: named colours, cards and buttons like thick paper, the font Archivo (ADR-029). The menu stays at the top and marks where you are.
- The home page shows a short example plan, a board to try, an example answer, what happens to your data, and answers to common questions.
- Without a graphics chip, with "less motion" or without JavaScript you get a still picture. Signing in works in all cases.
- Chats and plans have shorter lines, so they're easier to read on big screens. The chat form needs less room on phones.
- New packages: `three` 0.187.0, and `@types/three` for development. No migration, no new secrets. Browser tests: 9 → 10.

## 2026-12-24: Phase 10, safety review & launch ✅
- Limits hold with many requests at the same moment: before, 20 at once got 60 projects past a limit of 50. Tasks count toward the 10 MB.
- Only Google can create accounts: sign-up with e-mail is switched off in both databases.
- Security headers on every page (ADR-025). Login cookies can't be read by JavaScript and only travel over https.
- Stop on a plan now also stops the AI provider on the live site.
- The website asks its database for the time every four hours, so Supabase doesn't pause it (ADR-027).
- Friendly pages for "doesn't exist" and "something went wrong".
- Browser tests with Playwright (ADR-026), and the isolation test now runs with `npm test`. Tests: 145 → 146, plus 9 in the browser.
- New: a [runbook](runbook.md) for bad days. GitHub now warns about packages with security holes.
- The home page no longer says "under construction", and no longer promises that every AI answer knows your project.
- Migration `20261229000000_launch.sql`. Privacy page: what Vercel and Supabase see of a visit. New packages, only for testing: `@playwright/test`,
  `@electric-sql/pglite`, `@electric-sql/pglite-pgvector`.

## 2026-12-23: Phase 9, Knowledge Hub (ask) ✅
- **Ask your documents**: a chat about one project's documents. Every answer names its passages like [2]. A click shows the passage with
  document and page.
- The question is turned into numbers by the same model as the documents, and the database finds the 8 closest passages (ADR-023).
- Answers keep a copy of the passages they name. Text inside a PDF can't give the model a clickable link to show you (ADR-024).
- A question about documents counts as two AI requests: one to search, one to answer.
- Fixed: a chat whose first line had an emoji at exactly the 60th letter couldn't be saved. The title cut the emoji in half. (Since Phase 5.)
- Migration `20261228000000_ask_documents.sql`. The isolation test now also attacks the search.
- Privacy and Terms updated. Tests: 138 → 145. No new packages.

## 2026-12-23: Phase 8, Knowledge Hub (upload) ✅
- New page for every project: **Documents**. Add a PDF, and its text is split into pieces that remember their page.
- The PDF is read in the user's browser and never sent to us (ADR-021). This replaces the planned Supabase Storage.
- Each piece gets an embedding from the user's own key (Gemini, OpenAI or a compatible server). Indexing runs in small steps, waits when a
  free plan says "too many requests", and can be stopped and continued (ADR-022).
- Clear messages for scans, locked files, files that aren't PDFs, and too much text.
- Migration `20261227000000_documents.sql` (switches on pgvector). Documents share the 10 MB with chats and plans, at most 100
  documents and 3000 pieces. The isolation test now also attacks documents.
- The planner starts with the last model that *wrote* something, so never with an embedding model.
- Privacy and Terms updated. Tests: 122 → 138. New package: `pdfjs-dist` 6.5.438.

## 2026-12-23: Phase 7, edit & approve, board, limits ✅
- Edit a plan: change, add, remove and reorder everything. Saving makes a new version; the AI's version stays (ADR-019).
- **Approve** puts a plan's tasks on the project's board. Approving an edited plan keeps the progress of tasks with the same title.
- Board with To do / Doing / Done: buttons for keyboard and phone, dragging as an extra.
- Project name and description can be edited.
- Limits per user, enforced by the database (ADR-020): 20 AI requests per minute, 300 per day, 10 MB for chats and plans, and a
  maximum number of projects, keys, chats, plans and tasks. The usage log keeps the newest 5000 calls.
- A lost connection no longer replaces the page with an error. Every form keeps what you typed.
- Migration `20261226000000_board_and_limits.sql`; the isolation test now also attacks tasks, approval and the limits.
- Privacy and Terms updated. Tests: 122 (the new rules live in the database and are tested there). No new packages.

## 2026-12-23: Phase 6, Project Planner (generate) ✅
- New page for every project: **Make a plan** turns its name, description and your notes into requirements, a design and
  ordered tasks. You see the plan while it's being written.
- Every plan is kept as its own version. You can open and delete earlier ones.
- Works with every provider and server: the form of the answer is described in the prompt and checked by us (ADR-018).
- Chat and planner share `lib/ask-model.ts` and `components/model-picker.tsx`.
- Migration `20261225000000_plans.sql`; the isolation test now also attacks plans.
- The usage log remembers which key was used, so the planner starts with your last choice.
- Privacy page updated for plans. Tests: 111 → 122. No new packages.

## 2026-12-23: Phase 5, AI chat and usage log ✅
- Chat with any connected key: model picker, answers word by word, Stop, saved chats, delete.
- Usage page: every call with model, result, tokens, time to first word, total time and speed.
- Migration `20261224000000_chat_and_usage.sql`; the isolation test now also attacks chats, messages and usage.
- History comes from the database, never from the browser (ADR-015). Answers are shown as untrusted text (ADR-016).
- Switched off SDK defaults that cost money or privacy: silent retries, OpenAI's stored copies, conversations in our logs.
- The guard refuses more than 10 MB per answer. `vercel.json`: Stop reaches the provider.
- Privacy page updated for chats and usage. Tests: 77 → 111.

## 2026-12-23: Phase 4, BYOK key vault
- New page `/dashboard/keys`: connect, test and delete AI keys for Gemini, OpenAI, Anthropic or any OpenAI-compatible
  server. Includes a "get a free key" guide.
- Keys are encrypted with AES-256-GCM and tied to their workspace, provider and address (ADR-013).
- SSRF guard for all outgoing AI requests, built on Node's own modules (ADR-014). No new packages.
- Migration `20261223000000_api_keys.sql`; the isolation test now attacks saved keys too.
- New secret `KEY_ENCRYPTION_SECRET`: one in `.env.local`, a different one in Vercel.
- Shared page frame with a menu, one shared login check (`requireUser`) and one form helper.
- Fixed older problems: forms lost their text when saving failed; a project list that couldn't load said "No projects
  yet"; a Next.js clock warning on signed-in pages; an error page when submitting a form after signing out elsewhere.
- Privacy page updated for AI keys. Tests: 7 → 77.

## 2026-12-21: Phase 3, workspaces & projects ✅
- Live. The first deploy showed "workspace wasn't found" because the migration had only been run on dev;
  after running it on prod, everything worked. Added `lib/log.ts` so database errors appear in Vercel → Logs.
- Migration: `workspaces`, `workspace_members`, `projects` with grants + RLS; signup trigger creates a
  "Personal" workspace; `delete_my_account()` (ADR-011). Applied via SQL Editor (ADR-012).
- `supabase/tests/rls_isolation.sql` passes on dev.
- Dashboard: list, create and delete projects; "Delete my account".
- Zod validation + Vitest (7 tests). Privacy page updated.
- Updated `@types/node` to v24 (needed by Vitest; matches Node 24).

## 2026-12-21: Phase 2, Google sign-in ✅
- Live on https://forgespaceai.vercel.app with the `forgespace-prod` Supabase project; Google app published.
- Hit `redirect_uri_mismatch` twice (dev, then prod): each Supabase project's `/auth/v1/callback` must be in
  the Google client's Authorized redirect URIs.
- Supabase Auth with Google (PKCE): sign-in Server Action, `/auth/callback`, `/auth/error`, private `/dashboard`, sign-out.
- `proxy.ts` refreshes the session and guards `/dashboard` only; the landing page stays static.
- Added `/privacy` and `/terms` (moved forward from Phase 3: Google needs them to publish the sign-in app).
- Added `.env.example`; pinned `@supabase/supabase-js` 2.120.1 and `@supabase/ssr` 0.12.7.
- Wrote `docs/phase-02-google-sign-in/`, including the account setup guide.

## 2026-12-21: Plan change
- Moved "custom OpenAI-compatible endpoints" from after the MVP into Phase 4 (ADR-010), so FreeLLMAPI,
  Groq, OpenRouter and Ollama all connect through one URL + key path, with SSRF protection.

## 2026-12-21: Phase 1, setup ✅
- Live at https://forgespaceai.vercel.app (Vercel Hobby, auto-deploys on push to `main`).
- Renamed the free address from `forgespace-nine.vercel.app` to `forgespaceai.vercel.app` (the final address; Google sign-in in Phase 2 will be registered to it).
- Moved the project out of OneDrive to `C:\dev\ForgeSpace` (OneDrive struggles with `node_modules`).
- Created a Next.js 16.5.3 app with TypeScript, Tailwind CSS 4 and ESLint.
- Added the ForgeSpace landing page, page title, `CLAUDE.md` rules and a project README.
- Added a light/dark mode toggle (follows the OS until chosen, remembered, no flash on load).
- Removed unused template images.
- Wrote `docs/phase-01-setup/`.

## 2026-12-21: Planning
- Settled the product direction: ForgeSpace as the "project brain".
- Decided: zero cost, BYOK only, public release on Vercel, solo workspaces first.
- Planned 10 phases (one per day) for the MVP; GitHub, agents and MCP moved to after the MVP.
- Created the project docs: plan, tech stack, architecture, decisions, learning progress.
