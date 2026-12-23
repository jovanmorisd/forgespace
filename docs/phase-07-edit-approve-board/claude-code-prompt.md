# Phase 7: The Claude Code Prompt

```text
Build Phase 7 of ForgeSpace: edit and approve a plan, a task board, and limits per user.
Read CLAUDE.md, docs/00-project/decisions.md (ADR-011, 015, 017, 018) and docs/phase-06-project-planner first.

BEFORE CODING
- Look up today's real limits of Vercel Hobby and Supabase Free. Base our numbers on them and write down the date.

DATABASE (one migration + extend supabase/tests/rls_isolation.sql)
- tasks: rows made from an approved plan. Users may update only the status.
- approve_plan(): all or nothing, with the caller's own rights. Approving an edited plan must not lose progress.
- Limits live HERE, because signed-in users can reach the database without our website: rows per table, bytes, AI requests per
  minute and day. Count and check in one step. Users must not be able to reset them.
- An answer that was allowed to start must always be saveable.
- Prove the test: open holes on purpose, each must be caught.

SERVER
- Put the AI limit where every AI request has to pass, not in every route. If it can't count, refuse.
- Limits explain themselves to the user. All other database errors are logged and stay vague.

UI
- Editing saves a new version. Never lose typed text: lost connection, closed tab, refused save.
- Board: buttons first (keyboard, phone), dragging as an extra. Show moves at once, jump back if saving fails.
- Keep the keyboard focus on a moved card and announce the move to screen readers.

TEST
- Each limit exactly at its edge. Many requests at the same moment. Straight to the database with a normal login.
- Lost connection, server error, a second tab that approves another plan, phone width, hostile text.
- Run ALL chat and planner attacks from Phase 5 and 6 again.

DO NOT build teams, sharing, sorting inside a column, or editing tasks on the board.
```

## Why this prompt works

- **"Limits live HERE, because…"** gives the reason, so the agent makes the same choice in places the prompt doesn't mention.
- **"must not lose progress"** names the damage you fear. The way to avoid it is up to the agent.
- **"exactly at its edge"**: "one too many" is where counting mistakes hide.
- **"If it can't count, refuse"** decides the uncomfortable case before it happens.
