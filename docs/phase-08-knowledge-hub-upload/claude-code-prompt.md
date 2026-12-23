# Phase 8: The Claude Code Prompt

```text
Build Phase 8 of ForgeSpace: add PDFs to a project, split them into pieces and index them with embeddings.
Read CLAUDE.md, docs/00-project/decisions.md (ADR-013, 018, 020) and docs/phase-07-edit-approve-board first.

BEFORE CODING
- Look up today's facts: upload limits of Vercel, embedding models of Google and OpenAI (sizes, input limits, how to mark a
  text as a document), what pgvector offers on Supabase. Read the installed AI SDK docs, don't trust your memory.
- If a cheaper or more private way than our written plan exists, tell me and ask before changing the plan.

DATABASE (one migration + extend supabase/tests/rls_isolation.sql)
- documents and document_chunks. Every piece knows its page. Every document knows its key and model.
- Saving a document is all or nothing. The text can't be changed afterwards.
- Documents count towards the same 10 MB as chats and plans, embeddings included.
- Prove the test: open holes on purpose, each must be caught.

READING
- Read the PDF in the browser, in a worker, and load the reader only when it's needed.
- Clear messages for: scan, password, not a PDF, broken, too big, too much text.
- Pieces end after a sentence if possible, overlap a little, and never cross a page.

INDEXING
- Small steps the browser asks for. Progress is saved after every step. It must be possible to stop and continue.
- Only the user's own key, through unlockKey and guardedFetch. No automatic retries.
- Free plans have limits per minute: wait and go on by yourself, but not forever.

TEST
- Real PDFs of every bad kind, including one with a script inside and a hostile file name.
- A pretend AI server that limits, breaks off, answers nonsense, switches models, repeats the key.
- Stop, continue, leave the page, lose the connection. Development AND production build.
- Run ALL chat and planner attacks from earlier phases again.

DO NOT build questions and answers yet, OCR, other file types, or a vector index.
```

## Why this prompt works

- **"tell me and ask before changing the plan"**: the plan said "upload to Supabase Storage". Checking the facts first showed a better way, and
  the decision stayed with the owner.
- **"wait and go on by yourself, but not forever"** describes behaviour for a normal case (free plans), not only for the perfect case.
- **"Every piece knows its page"** is a rule for the *next* phase. Forgetting it now would mean adding every document again later.
- **"Development AND production build"**: workers and file paths are typical things that work in one and break in the other.
