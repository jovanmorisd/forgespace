# Phase 8: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 138 tests and build pass. Page numbers and order checked in the database with a real PDF. |
| Security | All 53 holes opened on purpose are caught. Our server never opens a user's file. |
| Data safety | Every step is saved. Stop, errors and a lost connection keep the progress. |
| Found by trying it | A small PDF waited 3 seconds for nothing. The planner would have suggested an embedding model for writing plans. |
| Tried for real | A real PDF with a real Gemini key on dev. Other providers were only tried with a pretend server. |
| Known limit | No scans. Some old Chinese, Japanese and Korean PDFs can't be read. |
| Left for later | Questions and answers with page numbers (9). |

---

## Self-check

<details><summary>1. What is an embedding?</summary>

A list of numbers that says what a text is about. Texts with similar meaning get similar numbers.
</details>

<details><summary>2. Why does every document remember its model?</summary>

Each model has its own "language" of numbers. The question in Phase 9 must be turned into numbers by the same model.
</details>

<details><summary>3. Why not one embedding for the whole document?</summary>

It would mix all topics. You'd find the document, but not the page that has the answer.
</details>

<details><summary>4. What's the overlap for?</summary>

A thought on the border between two pieces would be cut in half. With the overlap it's whole in one of them.
</details>

<details><summary>5. You choose a file in the form. Is it uploaded now?</summary>

No. The page can read it, but nothing is sent. ForgeSpace sends only the text, and only when you press "Add document".
</details>

<details><summary>6. What does a web worker do for the user?</summary>

The page keeps reacting while the PDF is being read.
</details>

<details><summary>7. How does "Continue" know where to go on?</summary>

It asks for pieces without an embedding. Those are exactly the ones that are missing.
</details>

<details><summary>8. Why does a job get a number, instead of <code>stopped = true</code>?</summary>

After Stop and a quick Continue the switch would be back on "go", and the old loop would run next to the new one.
</details>

<details><summary>9. <code>const pace = sleep(3100); await fetch(…); await pace;</code> The fetch takes 1 second. How long does all of it take?</summary>

3.1 seconds, not 4.1. The clock starts when `sleep` is called.
</details>

<details><summary>10. Our page already splits the text correctly. Why does the server check it again?</summary>

A Server Action is a public address. Anyone with an account can send anything to it.
</details>

## Try it yourself

1. Add a small PDF. Then run this in the SQL Editor on **dev** and look at the overlap:
   `select page, left(content, 80) as starts, right(content, 80) as ends from document_chunks order by id;`
2. Add a bigger PDF, press **Stop** in the middle, refresh the page, and press **Continue**.
3. Change the numbers in the similarity example in `learn.md` until "invoice" is closer to "cat" than "kitten" is.
