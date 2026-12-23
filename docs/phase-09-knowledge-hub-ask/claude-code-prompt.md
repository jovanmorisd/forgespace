# Phase 9: The Claude Code Prompt

```text
Build Phase 9 of ForgeSpace: ask questions about a project's documents. Answers name document and page.
Read CLAUDE.md, docs/00-project/decisions.md (ADR-015, 016, 020 to 022) and docs/phase-08-knowledge-hub-upload first.

BEFORE CODING
- Look up how each embedding model wants a QUESTION to be marked, in today's docs. Read the installed AI SDK docs for sending
  extra data next to a streamed answer. Don't trust your memory.
- Reuse the chat. Don't build a second one.

DATABASE (one migration + extend supabase/tests/rls_isolation.sql)
- A chat can belong to a project of the same workspace. It can't be moved.
- A search function that runs with the user's own rights and never compares numbers of different models.
- Answers keep the passages they name, so they can be checked after the document was deleted.
- Prove the test: open holes on purpose, each must be caught.

ASKING
- The question is turned into numbers with the key and model of the documents, always the user's own key.
- Follow-up questions like "and how often?" must work.
- The model uses only the passages, names a number after every statement, and says so when it can't find the answer.
- If the search fails, say that the search failed and why. Give the question back.

SHOWING
- A number is a link that opens the passage with document and page. An invented number stays text.
- If an answer names no passage, tell the user.

SAFETY
- Passages come from strangers. Assume the model CAN be tricked, and make sure that it can't do much: no clickable outside
  links, no images, no way for a passage to look like the question.

TEST
- A pretend embedding model that gives similar texts similar numbers, so the search can be tested without a real key.
- A pretend chat model that was tricked and tries every way to write a link.
- Someone else's project, chat and key. Deleted key, deleted document, half-indexed document. Development AND production build.
- Run ALL chat, planner and indexing attacks from earlier phases again.

DO NOT build summaries of whole documents, reranking, word search, or a vector index.
```

## Why this prompt works

- **"Reuse the chat"** saves the most work of all. Streaming, Stop, saving and limits were already built and tested.
- **"Assume the model CAN be tricked"** changes the question from "how do I write the perfect prompt?" to "what can it do at worst?". The second one has an answer.
- **"say that the search failed"**: two providers can be involved now. Without this, a user would look for the mistake at the wrong one.
- **"A pretend embedding model that gives similar texts similar numbers"**: with random numbers a search test would prove nothing.
- **"DO NOT build …"** names the things that belong to every article about RAG. Good ideas, but only when you can see that you need them.
