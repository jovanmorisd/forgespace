# Phase 5: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 111 tests and build pass. Every ending (done, stopped, refused, cut off, empty, endless) tested and logged. |
| Security | History can't be faked, keys never appear in errors or logs, answers are shown as untrusted text, RLS tested with 14 holes. |
| Cost to users | No silent retries; Stop reaches the provider; at most 40 earlier messages are sent. |
| Privacy | OpenAI's stored copies switched off; no conversations in our logs; Privacy page updated. |
| Left for later | Rate limits (7), project context (6), a lighter chat page (next update of `ai`). |

---

## Self-check

<details><summary>1. A language model has no memory. How can it still answer "and the second one?"</summary>

We send the earlier messages along with every question.
</details>

<details><summary>2. Why does the same short question cost more tokens late in a chat?</summary>

The whole chat so far is sent with it and counts as "tokens in".
</details>

<details><summary>3. Does streaming make the answer finish earlier?</summary>

No. You see the first word earlier. The last word comes at the same time.
</details>

<details><summary>4. What does <code>yield</code> do?</summary>

It hands out one value, pauses the function, and continues when the next value is asked for.
</details>

<details><summary>5. Our first recorder didn't log calls whose connection broke. Why not?</summary>

It saved at the normal end of the stream, and a broken stream never has one. Now the saving comes after a `try/catch`, so it always runs.
</details>

<details><summary>6. What would happen if Stop only hid the answer?</summary>

The model would keep writing and the user would pay for text nobody sees.
</details>

<details><summary>7. Why does the browser send only the newest message?</summary>

If it sent the history, someone could invent earlier messages. The database knows the real ones.
</details>

<details><summary>8. How can a picture in an answer steal your chat?</summary>

The model can be tricked into writing an image address that contains your chat. Showing the image sends that address to the attacker's server.
</details>

<details><summary>9. Why does the usage page show "–" instead of 0 for some calls?</summary>

The provider didn't report the number. 0 would claim something we don't know.
</details>

<details><summary>10. Why can't you delete rows from the usage log?</summary>

It's a record of what happened. If it could be changed, you couldn't trust it.
</details>

<details><summary>11. The AI SDK repeats failed calls by default. Why did we switch that off?</summary>

Free plans have daily limits, and failed tries often count too. One click should be one call.
</details>

<details><summary>12. Why do we treat an answer as untrusted, although we asked for it ourselves?</summary>

It can contain text from anywhere, including hidden instructions from a document or website.
</details>

**Got 10 or more right?** Tick Phase 5 in `docs/00-project/learning-progress.md`.
