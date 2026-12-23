# Phase 6: Project Planner (generate)

**Goal:** open a project, press **Make a plan**, and watch your idea turn into requirements, a technical design and ordered tasks.

## What was built

| Piece | File | What it does |
|---|---|---|
| Project page | `app/dashboard/projects/[id]/page.tsx` | One project: its plan, earlier plans, the form for a new one |
| Planner | `app/dashboard/projects/[id]/planner.tsx` | The form, Stop, and the plan while it's being written |
| Plan on screen | `app/dashboard/projects/[id]/plan-view.tsx` | Shows a plan, finished or half-written |
| Plan address | `app/api/plan/route.ts` | Receives the request, asks the model, saves the plan |
| The prompt | `lib/plan-prompt.ts` | What we tell the model, including the exact form of the answer |
| The checks | `lib/plan.ts` | Finds the plan in the answer, repairs small mistakes, refuses broken plans |
| Database | `supabase/migrations/20261225000000_plans.sql` | `plans`, and which key a call used |

**Moved, so chat and planner share it:** `lib/ask-model.ts` (key, streaming, logging; was inside the chat address) and
`components/model-picker.tsx` (key and model fields; was inside the chat page).

No new packages.

---

## Setup (your steps). No new secret.

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**:
1. Paste and run `supabase/migrations/20261225000000_plans.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

### Step B: Try it on your computer
Start FreeLLMAPI and `npm run dev`, open http://localhost:3000/dashboard and click a project's name. Pick a model, click **Make a plan**.

### Step C: Prod database (`forgespace-prod`)
Run the **same two files** again. Check the project name at the top of the page first!

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't load this project" | The new table is missing on that database | Run the migration on that project |
| "didn't answer with a usable plan" | The model wrote something else. Mostly small models | Try again, or choose a stronger model |
| "didn't finish the plan" | The model reached its longest possible answer | Choose a model that can write longer answers |
| "This plan wasn't saved" | You pressed Stop, or something went wrong | Copy what you need. Make a new plan |
| A plan that's too general | The AI only knows what you wrote | Write more in the project's description or the extra box |

## Checklist: Phase 6 is done when

- [x] `npm run lint`, `npm test` (122 tests) and `npm run build` pass
- [x] The isolation test passes in a throwaway Postgres and catches 21 holes opened on purpose. One more (deleting without a
  filter) can't be caught there, so it was checked separately
- [x] Tried against a fake AI that answers well, sloppily, in a wrapper, half, not at all, or with hostile text
- [x] Someone else's project or key: refused, and no AI call is made
- [x] Chat still passes all its Phase 5 tests after its code moved
- [x] Dev: migration + isolation test, a real plan
- [x] Prod: migration + isolation test
- [ ] Live: a real plan on https://forgespaceai.vercel.app

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | JSON, writing prompts, structured answers, checking what an AI sends |
| [code-walkthrough.md](code-walkthrough.md) | The important files, piece by piece |
| [design.md](design.md) | Diagrams, the table, what is saved when |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
