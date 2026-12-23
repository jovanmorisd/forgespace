# Phase 4: The Claude Code Prompt

```text
Build Phase 4 of ForgeSpace: the BYOK key vault. Read CLAUDE.md and docs/00-project/decisions.md
(ADR-001, 005, 006, 010) first. This phase stores other people's secrets: think like an attacker.

GOAL
On /dashboard/keys a signed-in user can connect an AI key (Gemini, OpenAI, Anthropic, or any OpenAI-compatible
server by address), test it and delete it. Keys are stored encrypted and never shown again.

BEFORE CODING
- Write the attack list: how would you abuse each part?
- Call each provider's list-models endpoint with an obviously fake key and write down the real status codes.
  Don't assume. Check OpenRouter without a key too.
- Read node_modules/next/dist/docs for anything about forms, layouts, cookies and proxy.

DATABASE (one migration)
- api_keys(id, workspace_id cascade, provider, base_url, encrypted_key ≤2000, last_four ≤4, created_at).
  base_url is set exactly when provider = 'openai-compatible'.
- RLS + grants for select, insert, delete. NO update. Extend supabase/tests/rls_isolation.sql.
- Run both files in a throwaway Postgres first. Then open holes on purpose and prove the test catches them.

ENCRYPTION (lib/crypto.ts)
- node:crypto, AES-256-GCM, new random IV each time, 32-byte KEY_ENCRYPTION_SECRET (base64), fail loudly if wrong.
- Bind workspace_id + provider + base_url as additional authenticated data.

SSRF GUARD (lib/guarded-fetch.ts), same signature as fetch
- Live site: https only; block private, loopback, link-local, metadata, IPv4-in-IPv6 and NAT64-wrapped private addresses;
  check at connection time through a custom DNS lookup; check IPs written in the URL separately; never follow redirects.
- Development: localhost allowed. No new packages.

KEY TEST (lib/test-key.ts)
- GET <api>/models, key in a header, 10 s timeout, never read the body.
- Never claim a key works if the server lists models for anyone. Never show or log raw errors: they can contain the key.

UI
- Test before saving. Keep what the user typed after an error; clear after success. Test in a real browser: React
  resets <form action> after every submit. Explain how to get a free key.
- Update the Privacy page before launch.

DONE WHEN
lint, tests and build pass; every flow works in a browser in development AND in the production build (the guard is
only active there); a missing secret and a missing table give clear messages; the key is in no log, page or browser file.

DO NOT
Add rate limits (Phase 7), the AI SDK (Phase 5) or key editing. Print any secret. Commit without asking.
```

## Lessons from this prompt

- **"Call each provider with a fake key first"** is the most valuable line. It revealed that OpenRouter says OK to any key
  and that Gemini uses 400. From reading documentation alone, we would probably have missed both.
- **"In development AND in the production build"**: the guard behaves differently in the two. Testing only one of them
  would have missed a bug that blocked every normal server on the live site.
- **"Open holes on purpose"**: asks the agent to prove its test, not just to write one.
