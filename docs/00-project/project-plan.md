# ForgeSpace – Project Plan & Status

_Last updated: 2026-12-24_

## What ForgeSpace is

A free, public web app where anyone signs in (with Google, or email and password), describes a software idea, and gets a
structured project plan (requirements, tasks, technical design). They can then upload documents and ask
questions about them, with every answer citing its sources.

**The big idea: ForgeSpace is the "project brain".** The plan, the tasks, the documents and the decisions
live in one place, and every AI call gets that shared context. ForgeSpace doesn't try to edit code like
Cursor or Claude Code. It plans and remembers, and later hands well-written task briefs to those coding
tools.

## Who it is for

Students and solo developers who want help turning ideas into clear plans, and who have (or can get for
free) an AI API key.

## Goals

- Release a working, public MVP in 10 phases (one phase per day).
- The owner understands and can explain every part. Each phase ends with learning docs.
- Safe for strangers to use: data isolation, encrypted keys, per-user limits.

## Non-goals (not now)

- Making money: no billing and no paid plans.
- Teams: workspaces are solo for now (the database is ready for teams later).
- Editing or running code. Coding tools already do this well, and running code safely needs sandboxes.

## Anti-goals (failure, even if the app "works")

- The owner gets a bill. **No credit card on any service, ever.**
- One user can see another user's data.
- A user's API key leaks (in logs, the browser, or the database in plain text).
- Code nobody understands.

## Hard constraints

| Constraint | What it means |
|---|---|
| Zero cost | Vercel Hobby, Supabase Free, `*.vercel.app` address, no paid services |
| BYOK only | Every AI call, embeddings included, uses the user's own key. There is no backup key. |
| Shared free limits | Per-user quotas (storage, projects, requests per minute) |
| Owner hardware | Windows 11, RTX 3050 4 GB, 16 GB RAM: no large local models; real AI goes through APIs |
| Public release | Privacy page, terms page, "delete my account" button |

## Phases (1 phase ≈ 1 day)

| # | Phase | You can… when it's done | Status |
|---|---|---|---|
| 1 | Setup & first deploy | Open a blank ForgeSpace on `*.vercel.app` | ✅ Done: live at https://forgespaceai.vercel.app |
| 2 | Google sign-in | Sign in and out with Google; read Privacy & Terms; Google app published for everyone | ✅ Done: live sign-in works, Google app published |
| 3 | Workspaces, projects & account deletion | Create projects; delete your account and all data; Privacy page updated for projects | ✅ Done: live, isolation test passes on dev and prod |
| 4 | BYOK key vault | Add, test and delete an AI key, stored encrypted; or connect any OpenAI-compatible URL (FreeLLMAPI, Groq, OpenRouter, Ollama via tunnel), with SSRF protection | ✅ Done: a real key works on the live site |
| 5 | AI chat & usage log | Chat with your chosen model; see tokens and speed per call | ✅ Done: a real chat works on the live site |
| 6 | Project Planner: generate | Describe an idea and get requirements, tasks and a design | ✅ Done: a real plan works on the live site |
| 7 | Project Planner: edit & approve | Edit and approve the plan and move tasks on a board; limits apply | ✅ Done: approving a plan and moving a task work on the live site |
| 8 | Knowledge Hub: upload | Add a PDF; it gets split into pieces and indexed | ✅ Done: adding a PDF works on the live site |
| 9 | Knowledge Hub: ask | Ask questions; answers cite the document and page | ✅ Done: asking a document works on the live site |
| 10 | Safety review & launch | Tests pass, security checklist done, public link shared | ✅ Done: live, tests pass, security checklist done; next: share the link |

**MVP = phases 1–10.**

## After the launch

| # | Phase | You can… when it's done | Status |
|---|---|---|---|
| 11 | The 3D redesign | See a live 3D home page and one style on every page, in light and dark | ✅ Done: live |
| 12 | Sign in with email and password | Create an account without Google, sign in, and choose a new password when you forgot it | 🔨 The new pages are live and work with Google. Email accounts wait for the email setup (Steps A to E of Phase 12) |
| 13 | Polish | Use one menu bar, a profile button, three dots and windows on every page | 🔨 Live; next: the owner tries it there after signing in |
| 14 | Appearance | Choose the background of your signed-in pages, and switch its movement off | 🔨 Live; next: the owner tries it there after signing in |
| 15 | See the code | Import public GitHub repos and look through their files next to your plan | 🔨 Built and tested; next: the new migration on dev, the owner tries it, then prod and the push |
| 16 | The desktop | Use a dock at the bottom, and see your background on every page | 🔨 Built and tested; next: the owner tries it on localhost |

## After the MVP (version 1 backlog, in order)

1. GitHub, in four steps (chosen by the owner on 2026-12-28): see the code (Phase 15), **ask the code** (answers name file and line), **check my plan** (the AI compares
   tasks with code, shows the proof, and you decide), private projects. Later: link tasks to issues.
2. Agent Studio: custom agents, tool calling, approval before any action that changes something, run history.
3. MCP: remote MCP servers only, with an allowlist and protection against internal addresses.
4. Project Intelligence: progress summaries, auto-updated docs, "export task brief for Claude Code".

## Definition of done for every phase

1. The feature works on the live site.
2. Its tests pass.
3. `docs/phase-NN-name/` is written (see [docs/README.md](../README.md)).
4. This status table, [changelog.md](changelog.md) and [learning-progress.md](learning-progress.md) are updated.
