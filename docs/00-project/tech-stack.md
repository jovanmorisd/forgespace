# Tech Stack

Every piece is free and needs no credit card. Exact versions are pinned when they're installed (Phase 1)
and written here.

| Layer | Choice | Why (in plain words) |
|---|---|---|
| Language | **TypeScript** | JavaScript plus "types": the editor catches many mistakes before you run the code. |
| Web framework | **Next.js** (App Router) | The pages (what you see) and the server code (the API) live in one project, so there's only one thing to learn and deploy. |
| UI library | **React** (comes with Next.js) | Builds screens out of reusable pieces called components. |
| Styling | **Tailwind CSS** | Small ready-made classes. Our own colours, cards and buttons have names in `app/globals.css` (ADR-029). |
| 3D | **three.js** | Draws the two scenes on the home page with the visitor's graphics chip. Nothing runs on our server, so it costs nothing (ADR-028). |
| Font | **Archivo** (Google Fonts, open licence) | One file with every width and weight. Next.js delivers it from our own address. |
| Database | **Supabase Postgres** | A real SQL database. Free plan, 2 projects (one for development, one for real users). |
| Login | **Supabase Auth** (Google, or email and password) | It checks passwords and makes the links; the database knows who is logged in. |
| Emails | **Gmail** through Supabase | Free, 500 a day. Only for confirming an address and for a new password (ADR-030). |
| Vector search | **pgvector** (inside Supabase) | Stores embeddings in the same database, so there's no extra service. |
| Reading PDFs | **PDF.js** (`pdfjs-dist`, by Mozilla) | The PDF reader inside Firefox. Runs in the user's browser, so we never receive the file (ADR-021). |
| AI calls | **Vercel AI SDK** + provider packages | One way of calling OpenAI, Anthropic and Google Gemini with the user's key, plus `@ai-sdk/openai-compatible` for any OpenAI-compatible URL (Groq, OpenRouter, FreeLLMAPI, Ollama). |
| Input checking | **Zod** | Checks that data coming in from users (or from AI) has the right shape. |
| Tests | **Vitest**, **Playwright**, **PGlite** | Small tests, a robot that clicks through the site, and a Postgres in memory for both. |
| Hosting | **Vercel Hobby** | Free for non-commercial projects. Deploys automatically on every push to GitHub. |
| Code hosting | **GitHub** | Version history and backup; triggers deploys. |

## Installed versions (pinned in package-lock.json)

| Package | Version | Added in |
|---|---|---|
| next | 16.5.3 | Phase 1 |
| react, react-dom | 19.3.1 | Phase 1 |
| tailwindcss | 4.3.3 | Phase 1 |
| typescript | 5.x | Phase 1 |
| eslint | 10.x | Phase 1 |
| @supabase/supabase-js | 2.120.1 | Phase 2 |
| @supabase/ssr | 0.12.7 | Phase 2 |
| zod | 4.6.7 | Phase 3 |
| vitest (dev) | 5.1.2 | Phase 3 |
| @types/node (dev) | 24.x (matches Node 24) | Phase 3 |
| ai | 7.1.7 | Phase 5 |
| @ai-sdk/react | 4.0.203 | Phase 5 |
| @ai-sdk/openai, anthropic, google, openai-compatible | 4.0.136, 4.0.121, 4.0.141, 3.0.106 | Phase 5 |
| markdown-to-jsx | 9.12.0 | Phase 5 |
| pdfjs-dist | 6.5.438 | Phase 8 |
| @playwright/test (dev) | 1.66.0 | Phase 10 |
| @electric-sql/pglite, pglite-pgvector (dev) | 0.6.3, 0.1.3 | Phase 10 |
| three, @types/three (dev) | 0.187.0 | Phase 11 |

New packages are installed only when that version has been public for at least a week, so a bad release has had time to be noticed.

Phase 4 added no packages: encryption (`node:crypto`) and the SSRF guard (`node:https`, `node:net`) come with Node.js.
Phase 6 added none either: the AI SDK and Zod already do what the planner needs.
Phases 7 and 9 also needed nothing new.

## Secrets

| Name | Where | Notes |
|---|---|---|
| `KEY_ENCRYPTION_SECRET` | `.env.local` and Vercel (two different values) | Unlocks users' AI keys. Lost = every saved key must be added again |

## Database changes

SQL migrations live in `supabase/migrations/` and are pasted into the Supabase SQL Editor, once per project
(dev first, then prod). `supabase/tests/rls_isolation.sql` proves data isolation and can be re-run any time. `npm test` runs it too, on a database in memory.

## Free providers we point users to (for their own keys)

- Google AI Studio (Gemini): free tier, and it supports embeddings, so it works for the Knowledge Hub too.
- Groq: free tier, very fast, chat only.
- OpenRouter: some models marked "free".

Limits and prices change, so check them before telling users.

## Local tools (already on the owner's machine, checked 2026-12-21)

- Node.js v24.12.0, npm 11.6.2, Git 2.51.1
