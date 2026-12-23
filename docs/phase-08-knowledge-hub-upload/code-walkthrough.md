# Phase 8: Code Walkthrough

Read them in this order. Follow one PDF from your hard disk to the database.

## 1. `lib/read-pdf.ts`: from file to text

```ts
const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
const pdf = await task.promise;
for (let number = 1; number <= pdf.numPages; number++) {
  onPage(number, pdf.numPages);
  const { items } = await (await pdf.getPage(number)).getTextContent();
  …
}
```
- A PDF has no sentences. It says "put these letters at this place". PDF.js gives us bits of text (`items`), and `hasEOL` means "a line ends
  here". We put them together again.
- `onPage` is a **callback**: a function handed in from outside. The reader doesn't know what a screen is. It only calls `onPage(3, 40)`, and the
  page decides to show "Reading page 3 of 40…".
- `break` when there's too much text already. No reason to read 5000 pages just to say no.
- `finally { await task.destroy(); }` runs **always**, after success and after an error. It closes the worker.

Every error thrown here is written for the user. That's why the page can show `error.message` directly.

## 2. `lib/split-text.ts`: from text to pieces

`clean` removes what only costs tokens. `/(?!\n)\p{Cc}/gu` is a **regular expression**, a search pattern: `\p{Cc}` means "any control
character", `(?!\n)` means "but not a line break". PDFs sometimes contain such invisible characters, and Postgres refuses one of them.

`splitText` is a loop: take 1200 letters, find a good place to cut, go back 200 letters, repeat.
```ts
const places = [after(". ", ".\n", …), after(" ", "\n")];
return places.find((place) => place > part.length / 2) ?? part.length;
```
"The first place that's in the second half: end of a sentence, else end of a word. If there's neither, cut at the end." `??` means "if there's
nothing on the left, take the right". Chinese has no spaces, so it needs that last case.

This file has no connection to the browser, the database or AI. That makes it the easiest one to test: `split-text.test.ts`.

## 3. `documents/actions.ts`: saving

`addDocument` checks everything again with Zod, though our own page just made it. A Server Action is a public address, and somebody can send
something else. Then **one** database call:
```ts
supabase.rpc("add_document", { to_project: projectId, …, chunks: pieces })
```
Document and pieces are saved together or not at all. You know that idea from `approve_plan`.

`next.config.ts` raises the size limit for actions from 1 to 4 MB, because the text of a big PDF needs it.

## 4. `app/api/index/route.ts`: 32 pieces at a time

Read it from top to bottom:
1. Is the id valid? Who's asking? Is it *their* document? (RLS)
2. Load the next 32 pieces **without** an embedding. None? Then `{ left: 0 }`.
3. `unlockKey`: counts the request, checks the limits, unlocks the key.
4. `embedPieces`, then log the call, also when it failed.
5. `save_embeddings` stores them and answers how many are left.

The route has no memory. "Where was I?" is answered by the database: *whatever has no embedding yet.* So continuing needs no extra code.

## 5. `lib/embed.ts`: talking to the provider

- `maxRetries: 0`: the AI SDK would try again by itself and use up a free plan.
- `dimensions: 768` only for models that can do it. `text-embedding-ada-002`, for example, would answer with an error.
- Google's models want to know whether a text is a *document* or a *question*. The older one has a setting for that. The newer one wants it in
  the text: `title: manual.pdf | text: …`. In Phase 9 the question gets its own label.

## 6. `documents/documents.tsx`: the page

The hardest part is stopping. A loop that waits can't be switched off from outside. So every job gets a number:
```ts
const job = useRef(0);
const mine = ++job.current;
const isStopped = () => job.current !== mine;
```
**Stop** raises the number. The old loop wakes up, sees that its number is no longer the current one, and ends. A simple `stopped = true` wouldn't be enough:
Stop and then quickly Continue would set it back to `false`, and *two* loops would run.

Leaving the page does the same, in the cleanup of `useEffect`.

`AddForm` is its own component, because it uses `useModelChoice`, which loads the list of models. Without a suitable key it isn't shown, and
nothing is loaded.

## 7. Small changes elsewhere

- `lib/list-models.ts`: one list, two questions: which models can chat, which can embed? Google says so. For others the name has to tell.
- `lib/log-call.ts`: moved out of `ask-model.ts`, because two places need it now.
- Project page: the planner starts with your last model. Now it looks only at calls that *wrote* something. Otherwise it would suggest an
  embedding model for writing plans.

## 8. The migration

- `halfvec` has no length in brackets, so any model fits, up to 4096 numbers.
- Users may update only the column `embedding`. The text stays as it was added.
- `save_embeddings` refuses a different length than before. Some servers quietly switch models, and searching such a mix would give nonsense.
- `saved_bytes` now counts documents too. The trigger also runs after **update**, because the embeddings arrive later and are bigger than the
  text.
