# Phase 6: The Claude Code Prompt

```text
Build Phase 6 of ForgeSpace: turn a project into a plan (requirements, design, ordered tasks) with the user's own key.
Read CLAUDE.md, docs/00-project/decisions.md (ADR-001, 005, 015, 016) and docs/phase-05-chat-and-usage first.

BEFORE CODING
- Read node_modules/ai/docs on structured data AND the source of @ai-sdk/openai-compatible: what is really sent to servers
  that don't support schemas?

DATABASE (one migration + extend supabase/tests/rls_isolation.sql)
- plans: jsonb content with a size limit, foreign key on project AND workspace, no update permission (every plan is a new row).
- Prove the test: open holes on purpose, each must be caught.

SERVER
- Don't copy the chat route. Move key handling, streaming and logging into one shared file, then run ALL chat tests again.
- The browser sends only: project id, key id, model, notes. Load the project from the database.
- Describe the JSON form in the prompt, so it works with every provider. One test must tie the example in the prompt to the Zod shape.
- Forgive small mistakes (capitals, missing details, text or ``` around the JSON). Refuse incomplete plans. Never save half a plan.

UI
- Show the plan while it's being written. Stop. Say clearly when a plan wasn't saved. Keep and list earlier plans.
- Everything in a plan is untrusted: plain text only.

TEST with a fake AI that writes a good plan, a wrapped one, a sloppy one, half a plan, no plan, a hostile plan, or hangs up.
Cut a plan at EVERY character: none of them may count as finished. Try: stop and then open an older plan; leave halfway.

DO NOT build editing, approval, a task board or limits (Phase 7).
```

## Why this prompt works

- **"what is really sent"** sends the agent to the source code. The docs alone don't say that custom servers never get the schema.
- **"Don't copy, move, then test again"** prevents two versions of the same security code.
- **"Cut a plan at EVERY character"** is a test nobody could do by hand, and a computer does in a blink.
- **"DO NOT build"** keeps tomorrow's work out of today's.
