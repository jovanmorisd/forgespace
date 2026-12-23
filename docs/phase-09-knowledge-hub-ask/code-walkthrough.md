# Phase 9: Code Walkthrough

Follow one question: *"How often do I clean the filter?"*

## 1. `documents.tsx` and `chat/actions.ts`: the button

```tsx
<form action={newChat}>
  <input type="hidden" name="project" value={projectId} />
  <button type="submit">Ask your documents</button>
</form>
```
A hidden field is part of the form but not visible. `newChat` reads it and sends you to `/dashboard/chat/<new id>?project=<project id>`. Nothing is saved
yet. A new chat is only an address, as in Phase 5.

## 2. `chat/[id]/page.tsx`: normal chat or document chat?

- The chat is **saved** already: the database knows its project. The address doesn't matter.
- The chat is **new**: the address says it. RLS makes sure that it's *your* project. Otherwise you get "not found".

## 3. `app/api/chat/route.ts`: the same route, one more step

```ts
const projectId = chat.data ? chat.data.project_id : (input.data.projectId ?? null);
```
Read it as: "Does the chat exist? Then use *its* project. If not, use the one from the request, or none." So nobody can move a chat to another project
by sending a different id.

If there's a project, `searchDocuments` runs. It gives back either passages or a finished error answer (`Response`), and the code only needs:
```ts
if (found instanceof Response) return found;
```
Then the model gets different `instructions` and a different last message. Everything else, like streaming, Stop, saving and the usage log, is the code from Phase 5.

`withoutMarks` removes [2] from *earlier* answers before they're sent again. Passage 2 of the last question is a different one now, and old numbers would confuse the model.

## 4. `lib/search-documents.ts`: finding passages

1. Which embedding models were used in this project, and with which key? Usually one of each.
2. For every model: turn the question into numbers (`embedWithKey`), then call `search_documents` in the database.
3. Merge the lists by taking turns, keep 8, number them 1 to 8.

`new Map()` is a list of pairs, here *model → key*. Setting the same model twice keeps one entry, so every model is asked only once.

If the key of a document was deleted, we try the key you picked in the chat. If that fails too, the message says exactly that.

## 5. `lib/embed-with-key.ts`: moved, not written

These lines used to be in the index route of Phase 8: unlock the key, get embeddings, explain errors, log the call. Now two places need them, so they
have their own file. That's **refactoring**: changing where code lives without changing what it does. All attacks of Phase 8 ran again
afterwards to prove it.

`embedTexts` has a small new trick: with a `title` the texts are parts of a document, without one they're questions. Google's models want to know the
difference.

## 6. `search_documents()` in the migration

```sql
where doc.project_id = in_project and doc.model = with_model
  and extensions.vector_dims(piece.embedding) = extensions.vector_dims(question)
order by piece.embedding operator(extensions.<=>) question
limit 8;
```
- It runs with **your** rights, so RLS applies. Someone else's project id finds nothing.
- `operator(extensions.<=>)` is the long way to write `<=>`. Our functions trust no default place for names (`search_path = ''`), so we say where the operator lives.
- Pieces that aren't indexed yet have no embedding. Their number of dimensions is "unknown", and "unknown = 768" isn't true, so they drop out.

## 7. `lib/document-prompt.ts`: the desk

Two things: the rules, and the message with passages (as JSON) and question. Read the rules once in full. Each one is there because models do the opposite when
nobody tells them: add their own knowledge, guess, or write a list of sources with invented pages.

## 8. `lib/ask-model.ts`: passages first, then the answer

`withSources` sends one extra piece, `data-sources`, before the answer. So the browser can make [2] clickable while the text is still being written. In the end, only the passages
the answer really names are saved (`citedIn`).

## 9. `lib/citations.ts`: numbers in text

`splitMarks` cuts a text at its marks:
```ts
splitMarks("Rinse it [1, 2].");   // ["Rinse it ", 1, 2, "."]
```
Text stays text, and marks become numbers. The other functions are one line each because they use this one. No browser, no database, no AI in this file, so it's easy to test:
`citations.test.ts`.

## 10. `components/markdown.tsx`: clickable, but safely

`FormattedAnswer` has one new optional property: `linkTo`. Without it, everything is as before. With it, three things change:
1. A mark with a known passage becomes a link to that passage *on this page*. The click also opens it.
2. Every other link becomes text, with its address in round brackets.
3. Addresses in plain text aren't turned into links.

Code like `arr[1]` isn't touched, because the Markdown package tells us which parts are code.

`markdown.test.ts` plays a tricked model and tries eight ways to write a link or an image. If somebody changes this file later and opens a hole, the test
fails. (So that tests understand `@/…`, `vitest.config.mts` got one more short name.)

## 11. `conversation.tsx`: showing the passages

`Answer` is a new component. No sources? Then it's the plain answer from Phase 5. With sources, it adds a `<details>` box for each named passage. And if a finished answer names
none, it says so, because then you have nothing to compare it with.
