# Phase 5: AI Chat & Usage Log

**Goal:** chat with the model you choose, using your own key. Answers appear word by word, chats are saved, and every
call is logged with its tokens and speed.

## What was built

| Piece | File | What it does |
|---|---|---|
| Chat list | `app/dashboard/chat/page.tsx` | Your chats, a "New chat" button, delete |
| Conversation | `app/dashboard/chat/[id]/` | The chat itself: key and model picker, Send, Stop |
| Chat address | `app/api/chat/route.ts` | Receives a message, calls the provider, streams the answer back |
| Recorder | `lib/record-answer.ts` | Notes text, time and tokens, and always saves at the end |
| Model list | `lib/list-models.ts` | Asks a provider which models your key can use |
| One door to all providers | `lib/language-model.ts` | Your key + our SSRF guard, for every provider |
| Clear errors | `lib/explain-ai-error.ts` | Turns "429" into something you can act on, never showing the key |
| Formatting | `components/markdown.tsx` | Headings, lists, tables and code in answers, safely |
| Usage page | `app/dashboard/usage/page.tsx` | Your last 100 calls |
| Database | `supabase/migrations/20261224000000_chat_and_usage.sql` | `chats`, `messages`, `model_calls` |
| Vercel setting | `vercel.json` | Pressing Stop also stops the provider |

New packages (pinned, all at least a week old when installed): `ai` 7.1.7, `@ai-sdk/react`, `@ai-sdk/openai`, `@ai-sdk/anthropic`,
`@ai-sdk/google`, `@ai-sdk/openai-compatible`, and `markdown-to-jsx` 9.12.0 (one single package, no dependencies).

---

## Setup (your steps). No new secret this time.

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**:
1. Paste and run `supabase/migrations/20261224000000_chat_and_usage.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

### Step B: Try it on your computer
Start FreeLLMAPI and `npm run dev`, open http://localhost:3000/dashboard/chat, click **New chat**, pick a model and ask something.
Also try **Stop** halfway through a long answer, then look at the **Usage** page.

### Step C: Prod database (`forgespace-prod`)
Run the **same two files** again. Check the project name at the top of the page first!

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't load your chats" / "this chat" | The new tables are missing on that database | Run the migration on that project |
| "Too many requests, or your plan's limit is used up" (429) | The provider's free limit | Wait, or choose another model |
| "This model isn't available with your key" (404) | Wrong name, or your plan doesn't include it | Choose one from the list |
| "The model sent an empty answer" | It happens, mostly with small free models | Try again or choose another model |
| No numbers for tokens | That server doesn't report them | Nothing to fix. Time is still measured |

## Checklist: Phase 5 is done when

- [x] `npm run lint`, `npm test` (111 tests) and `npm run build` pass
- [x] The isolation test passes in a throwaway Postgres and catches 14 holes opened on purpose
- [x] Tried against a misbehaving AI server: limits, wrong key, empty answers, broken connections, endless answers, Stop
- [x] Real providers answered a fake key as expected, in the production build
- [x] A hostile answer (hidden image, script, `javascript:` link) does nothing
- [x] Dev: migration + isolation test, a real chat with FreeLLMAPI
- [x] Prod: migration + isolation test
- [ ] Live: a real chat on https://forgespaceai.vercel.app/dashboard/chat

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | How language models work, tokens, streaming, loops over streams, untrusted answers |
| [code-walkthrough.md](code-walkthrough.md) | The important files, piece by piece |
| [design.md](design.md) | Diagrams, tables, what is saved when, the attack list |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
