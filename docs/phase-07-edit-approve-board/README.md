# Phase 7: Project Planner (edit & approve), board and limits

**Goal:** the AI proposes, **you decide**. Edit a plan, approve it, and move its tasks across a board. And nobody can use up the free
plans that everybody shares.

## What was built

| Piece | File | What it does |
|---|---|---|
| Plan editor | `app/dashboard/projects/[id]/plan-editor.tsx` | Change, add, remove and reorder everything in a plan |
| Saved plan | `app/dashboard/projects/[id]/saved-plan.tsx` | Approve, Edit, Delete |
| Its actions | `app/dashboard/projects/[id]/actions.ts` | `savePlan`, `approvePlan`, `deletePlan` |
| Board | `app/dashboard/projects/[id]/board/` | Three columns: To do, Doing, Done |
| Project editing | `app/dashboard/forms.tsx` (since Phase 13: `ProjectMenu`) | Change a project's name and description |
| Limits in code | `lib/saved-keys.ts` (`overLimit`) | Asks the database before every AI request |
| Database | `supabase/migrations/20261226000000_board_and_limits.sql` | `tasks`, `approve_plan()`, all limits |

No new packages.

## The limits

| What | Limit per user |
|---|---|
| Requests to AI providers | 20 per minute, 300 per day (UTC) |
| Chats and plans together | 10 MB (roughly 10 million letters) |
| Projects / AI keys / chats / plans / tasks | 50 / 20 / 1000 / 500 / 2000 |
| Usage log | the newest 5000 calls (and those that wrote a plan you still have) |

Testing a key and loading the list of models count as requests too, because our server does work for them.

---

## Setup (your steps). No new secret.

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**:
1. Paste and run `supabase/migrations/20261226000000_board_and_limits.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

### Step B: Try it on your computer
Open a project with a plan. **Edit** something and save. **Approve and put on the board**. Move a task with the buttons, then by
**dragging** it with the mouse.

### Step C: Prod database (`forgespace-prod`)
Run the **same two files** again. Check the project name at the top of the page first!

**This time the order matters more than before.** The new code refuses every AI request if the database can't count it. Pushing before
Step C would switch off chat and plans on the live site.

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't check your limits" | The migration is missing on that database | Run it there |
| "Couldn't load this project" | Same reason: the `tasks` table is missing | Run it there |
| "20 AI requests in a minute" | You reached the limit per minute | Wait a minute |
| "Your chats and plans take up all of your 10 MB" | Your space is full | Delete old chats or plans |
| "Your board changed in the meantime" | You approved another plan in a second tab | Nothing: you now see the current board |

## Checklist: Phase 7 is done when

- [x] `npm run lint`, `npm test` (122 tests) and `npm run build` pass
- [x] The isolation test passes in a throwaway Postgres and catches all 34 holes opened on purpose
- [x] Every limit tried exactly at its edge: the last one fits, one more is refused
- [x] 8 requests at the same moment with 3 left: exactly 3 get through
- [x] Limits can't be reset or skipped by talking to the database directly
- [x] Editing, approving and moving tried in a browser: lost connection, server error, two tabs, phone width, hostile text
- [x] All Phase 5 and 6 attacks on chat and planner give the same results as before
- [x] Dev: migration + isolation test, dragging a task with a real mouse
- [x] Prod: migration + isolation test
- [x] Live: approve a plan and move a task on https://forgespaceai.vercel.app

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | Human-in-the-loop, React state, instant updates, database functions, rate limits |
| [code-walkthrough.md](code-walkthrough.md) | The important files, piece by piece |
| [design.md](design.md) | Diagrams, the table, what approving does, attack list |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
