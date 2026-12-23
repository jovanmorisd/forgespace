# Phase 8: Knowledge Hub (upload)

**Goal:** give your project documents. You add a PDF, ForgeSpace reads it, splits the text into pieces and makes every piece searchable *by
meaning*. In Phase 9 you'll ask questions, and the answer will name the page.

## What was built

| Piece | File | What it does |
|---|---|---|
| Documents page | `app/dashboard/projects/[id]/documents/` | Add a PDF, see the progress, continue, delete |
| PDF reader | `lib/read-pdf.ts` | Reads the text of every page **in your browser** |
| Splitter | `lib/split-text.ts` | Cuts the text into pieces that remember their page |
| Embeddings | `lib/embed.ts` | Asks your AI provider for the numbers of each piece |
| Indexing | `app/api/index/route.ts` | Does the next 32 pieces and says how many are left |
| Database | `supabase/migrations/20261227000000_documents.sql` | `documents`, `document_chunks`, limits, pgvector |

New package: `pdfjs-dist` (PDF.js, the PDF reader inside Firefox, made by Mozilla).

## The limits

| What | Limit |
|---|---|
| Size of a PDF | 50 MB (it stays on your computer, this only protects your browser tab) |
| Text of a PDF | 1000 pieces, about 250 full pages |
| Per user | 100 documents, 3000 pieces, and **10 MB together with chats and plans** |

A PDF of 250 full pages takes about 2.7 MB: 1.2 MB of text and 1.5 MB of numbers.

---

## Setup (your steps). No new secret.

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**:
1. Paste and run `supabase/migrations/20261227000000_documents.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

The migration also switches on **pgvector**, the part of Postgres that stores embeddings. Nothing to click for that.

### Step B: Try it on your computer
You need a key that offers **embedding models**. A free Google Gemini key does: choose `gemini-embedding-2`. Groq and Anthropic have none.

Open a project → **Documents** → choose a PDF (one with text you can select with the mouse) → **Add document**. Wait for "Ready".

### Step C: Prod database (`forgespace-prod`)
Run the **same two files** again, **before** the push. Check the project name at the top of the page first!

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't load your documents" | The migration is missing on that database | Run it there |
| `type "extensions.halfvec" does not exist` while running the migration | pgvector was already switched on in another place | Database → Extensions → switch `vector` off, then run the migration again |
| "There's no readable text in this PDF" | It's a scan: photos of pages | Use a PDF with real text |
| "This key seems to have no embedding models" | That provider can only chat | Choose another key |
| "Your AI provider allows only a little per minute" | Normal on free plans | Leave the page open, it goes on by itself |
| It stops with "plan's limit is used up" | Often the limit per *day*. Users report about 1000 requests per day on Gemini's free plan, and each piece may count as one. See your limit in Google AI Studio | Press **Continue** tomorrow |
| "The key for this document was deleted" | Every document belongs to one key and model | Delete the document and add it again |

## Checklist: Phase 8 is done when

- [x] `npm run lint`, `npm test` (138 tests) and `npm run build` pass
- [x] The isolation test passes in a throwaway Postgres and catches all 53 holes opened on purpose
- [x] Every new limit tried at its edge, also with very long embeddings
- [x] 11 PDFs tried in the browser: normal, long, too long, scan, locked, cut off, empty, not a PDF, old Japanese, with a script inside, hostile file name
- [x] Indexing tried with a server that limits, breaks, switches models, answers nonsense or repeats the key
- [x] Stop, continue, leaving the page, lost connection, phone width (development build)
- [x] Production build: reading PDFs, clear messages for bad files, the PDF reader loads only when needed, all attacks
- [x] Chat and planner give the same results as before
- [x] Dev: migration, a real PDF with a real key (`gemini-embedding-001`)
- [x] Prod: migration + isolation test
- [x] Live: add a PDF on https://forgespaceai.vercel.app

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | Embeddings, pieces, files in the browser, workers, slow work in small steps |
| [code-walkthrough.md](code-walkthrough.md) | The important files, piece by piece |
| [design.md](design.md) | Diagrams, tables, sizes, attack list |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
