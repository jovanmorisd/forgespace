# Phase 5: The Claude Code Prompt

```text
Build Phase 5 of ForgeSpace: streaming chat with the user's own key, and a usage log.
Read CLAUDE.md, docs/00-project/decisions.md (ADR-001, 005, 010, 013, 014) and docs/phase-04-byok-key-vault first.

BEFORE CODING
- Install the AI SDK packages with pinned versions that are at least a week old. Check their real publish dates.
- Use ONLY the docs in node_modules/ai/docs and the source next to them. This SDK changes monthly; don't trust memory.
- List every default that costs the user money or privacy (retries, stored conversations, error logging) and decide on each.

DATABASE (one migration + extend supabase/tests/rls_isolation.sql)
- chats, messages (order = counting id; foreign key on chat AND workspace), model_calls (log: no update, no delete).
- Prove the test: open holes on purpose, each must be caught.

SERVER (app/api/chat/route.ts)
- The browser sends only: chat id, key id, model, new message. Load history from the database.
- Every provider through lib/guarded-fetch.ts. Limit the size of an answer. Time limits below Vercel's 300 s.
- Stop must reach the provider (abortSignal + supportsCancellation in vercel.json).
- Log EVERY call: ok, stopped, failed. Save question and answer together, also when stopped or cut off.
- Errors: useful, never containing the key; no conversation in our logs.

UI
- Pick key and model, Send/Stop, tokens and speed under each answer. A question without an answer goes back into the text box.
- Answers are untrusted: no HTML, no javascript: links, no images.

TEST with a fake AI server that can: refuse, limit, answer nothing, cut the connection, never stop, think first, send hostile
Markdown. Test the address directly, then in a browser, in development AND in the production build.

DO NOT add rate limits (Phase 7), project context (Phase 6) or tools. Commit without asking.
```

## Lessons from this prompt

- **"A fake AI server that misbehaves"** found the most important bug of this phase. A friendly test server never cuts the connection.
- **"List every default that costs money or privacy"**: agents happily accept defaults. You have to ask for this.
- **"Check their real publish dates"**: the first try installed versions that were only five days old, although the plan said a week.
