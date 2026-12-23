# Phase 9: Knowledge Hub (ask)

**Goal:** ask a question in your own words and get an answer from *your* documents, with the page it comes from, so you can check it.

## What was built

| Piece | File | What it does |
|---|---|---|
| "Ask your documents" | `app/dashboard/projects/[id]/documents/documents.tsx` | The button appears as soon as a document can be searched |
| The search | `lib/search-documents.ts` + `search_documents()` in the database | Finds the 8 passages that fit the question best |
| The instructions | `lib/document-prompt.ts` | Tells the model: only use these passages, name the number, don't guess |
| The answer | `app/api/chat/route.ts` | The chat from Phase 5, now with a search before the answer |
| Clickable numbers | `lib/citations.ts`, `components/markdown.tsx` | Turns [2] into a link that opens passage 2 |
| Database | `supabase/migrations/20261228000000_ask_documents.sql` | A chat can belong to a project, answers keep their passages, the search |

No new packages and no new secrets.

## Good to know

- One question counts as **two AI requests**: one to search, one to answer. If your documents were added with different embedding models, it's
  one search per model.
- The model sees only the 8 passages that fit best, **not the whole document**. "How often do I clean the filter?" works well. "Summarize this
  book" doesn't.
- The key that searches is the one the document was added with. The key that answers is the one you choose in the chat. They can be different:
  Gemini to search, Groq to answer.
- If you delete a document, old answers keep the passages they name. Delete the chat to remove those too.

---

## Setup (your steps). No new secret.

**The order matters: database first, then the push.** The new code reads the new columns. Without the migration, *every* chat on that site would
stop loading, normal ones too.

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**:
1. Paste and run `supabase/migrations/20261228000000_ask_documents.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

### Step B: Try it on your computer
Open a project with a document that says "Ready" → **Ask your documents**. Ask something that you know is in there, using other words than the
document does. Click a number in the answer and compare. Then ask something that is *not* in there: the model should say so.

### Step C: Prod database (`forgespace-prod`)
Run the **same two files** again, **before** the push. Check the project name at the top of the page first!

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't load this chat" on every chat | The migration is missing on that database | Run it there |
| `column "project_id" of relation "chats" already exists` | You ran the migration a second time | Nothing to do, it's already in |
| No "Ask your documents" button | No document has an indexed piece yet | Wait for "Ready", or press **Continue** |
| "Couldn't search your documents with …" | The *search* failed, not the answer. The rest of the message says why | Often a limit per minute: wait and send again. Your question is still in the text box |
| "The key they were added with is gone…" | You deleted that key, and the one you picked can't use that model | Add a key of the same provider, or add the document again |
| "This answer names no page, so you can't check it here." | The model didn't name a passage. Small models often forget | Don't trust it blindly. Try a stronger model |
| "I couldn't find that in the documents", but it's there | The search didn't find that place | Ask with words closer to the document's |

## Checklist: Phase 9 is done when

- [x] `npm run lint`, `npm test` (145 tests) and `npm run build` pass
- [x] The isolation test passes in a throwaway Postgres and catches all 56 holes opened on purpose
- [x] The search at its edges: order, other models, other lengths, zeros, never more than 8, another user's project
- [x] Questions attacked on the server: someone else's project, chat or key, nonsense, broken servers, limits, emoji cut in half
- [x] A pretend model that was tricked: no outside link can be clicked, no image is loaded, code stays code
- [x] In the browser: ask, open a passage, follow-up, Stop, refused answer, reload, deleted document, long names, phone width
- [x] Production build: the same attacks, and a saved answer with its passages
- [x] Chat, planner and indexing give the same results as before
- [ ] Dev: migration + isolation test
- [ ] Dev: a real question about a real PDF with a real key
- [ ] Prod: migration + isolation test
- [ ] Live: ask a question on https://forgespaceai.vercel.app

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | RAG, search by meaning, citations, prompt injection, the JavaScript of this phase |
| [code-walkthrough.md](code-walkthrough.md) | One question, followed through every file |
| [design.md](design.md) | Diagrams, tables, where the numbers come from, attack list |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
