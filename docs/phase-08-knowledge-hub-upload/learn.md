# Phase 8: Learn

## 1. The problem: Ctrl+F only finds letters

Your manual says *"Rinse the strainer every month."* You ask: *"How often do I clean the filter?"* Not one important word is the same.
Ctrl+F finds nothing. A person knows it's the same thing. How can a computer know?

## 2. Embeddings: meaning as numbers

An **embedding model** reads a text and answers with a list of numbers. It learned from huge amounts of text to give *similar* numbers to
texts with *similar* meaning. Imagine only three numbers, for "animal", "young" and "money":

| Text | animal | young | money |
|---|---|---|---|
| cat | 0.9 | 0.1 | 0.0 |
| kitten | 0.8 | 0.2 | 0.1 |
| invoice | 0.0 | 0.2 | 0.9 |

Real models use hundreds of numbers (we store 768), and nobody can say what a single one means. Such a list is called a **vector**.

How alike are two vectors? **Cosine similarity** answers that: 1 means "same direction", 0 means "nothing in common". Paste this into your
browser's console (`F12`):
```js
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const similarity = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));

similarity([0.9, 0.1, 0], [0.8, 0.2, 0.1]);   // cat, kitten:  0.98
similarity([0.9, 0.1, 0], [0, 0.2, 0.9]);     // cat, invoice: 0.02
```
`reduce` walks through a list and collects one result. Here: a sum.

**Important:** every model has its own secret language of numbers. You can't compare numbers from two different models. That's why each
document remembers its model.

## 3. Why pieces, and not the whole document?

One embedding for 200 pages would say "this is about a washing machine". Too vague to find anything. So the text is cut into **pieces**
(English: *chunks*):

| Too big | Too small |
|---|---|
| Many topics in one piece, found for everything and nothing | "Every month." What? The meaning is gone |

Ours have at most 1200 letters, a few paragraphs. Three rules:
1. **Cut after a sentence** if possible, otherwise after a word.
2. **Overlap**: the last 200 letters are repeated in the next piece. A thought on the border is whole in at least one of them.
3. **Never across a page.** So every piece knows its page, and Phase 9 can say "page 12".

## 4. A file in the browser

```html
<input type="file" name="file" accept="application/pdf,.pdf" />
```
Choosing a file does **not** upload it. The page only gets a `File` object, and JavaScript can read it right there:
```ts
file.name                    // "manual.pdf"
file.size                    // in bytes
await file.arrayBuffer()     // everything inside
```
We read the PDF in *your* browser and send only the text. We never have your file. (`accept` is only a hint. Someone can still choose a photo
renamed to `.pdf`, so the code must survive that.)

## 5. Loading code only when it's needed

The PDF reader is big (about 1.8 MB). Most visits to the page don't add a PDF. So instead of `import` at the top of the file:
```ts
const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
```
This **dynamic import** downloads the code at that moment.

## 6. Workers: a second pair of hands

JavaScript in a page does one thing at a time. While it calculates, no button works and nothing scrolls. A **web worker** is a second program
running next to the page. The two send each other messages. PDF.js does the hard work in a worker, so your page stays alive.

## 7. Slow work in small steps

1000 pieces take minutes. One long request would be a bad idea: servers cut off long requests, and one problem near the end would lose
everything. So the browser asks again and again:
```ts
while (!isStopped()) {
  const response = await fetch("/api/index", …);   // "do the next 32"
  const { left } = await response.json();          // "128 left"
  if (!left) return;
}
```
Every step is saved. Close the laptop in the middle, press **Continue** tomorrow, and it goes on where it stopped. Work that can be repeated
or continued without damage is worth a lot. You'll see this idea everywhere in software.

## 8. Being polite: pace and Retry-After

- **Pace**: at least 3.1 seconds from one request to the next, so we stay below our own 20 requests per minute.
- **429 Too Many Requests**: the provider says "slow down". Our server adds the header `Retry-After: 60`, a standard way to say "try again in
  60 seconds". The browser waits and goes on. After three waits in a row it gives up and shows you the reason.

```ts
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pace = sleep(3100);        // starts the clock, doesn't wait yet
const response = await fetch(…); // takes 1 second
await pace;                      // waits only for the rest: 2.1 seconds
```
A **Promise** starts right away. `await` only waits for its end.

## 9. pgvector: vectors in Postgres

Postgres doesn't know vectors by itself. The extension **pgvector** adds them. We use the type `halfvec`: 2 bytes per number instead of 4. The
numbers get a little less exact, and the search results stay practically the same, for half the space.

There are special indexes that make searching millions of vectors fast. You have at most 3000. Comparing them all takes a moment, so we don't need
one. *Don't build for a size you don't have.*
