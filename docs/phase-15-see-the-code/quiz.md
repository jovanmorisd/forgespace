# Phase 15: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, small tests, browser tests and the build pass. Tried with four real projects |
| Security | Code is shown as text only. One rule (CSP) got a little looser, for two addresses of GitHub |
| Speed | 37,813 files: connected in about 4 seconds, the search follows your typing. A normal file opens in about 0.2 seconds |
| Accessibility | Works with the keyboard, contrast measured. A real screen reader was not tried |
| Known limit | Only public projects |
| Known limit | Only the main branch |
| Known limit | A keyword in a normal sentence gets a colour too |
| Known limit | Tested with Edge on one Windows computer. Real phones, Safari and Firefox are still open |

---

## Self-check

<details><summary>1. Why does your browser ask GitHub, and not our server?</summary>

GitHub allows 60 requests an hour for each internet connection. On our server, all users together would have to share them.
</details>

<details><summary>2. What do we save, and what not?</summary>

Only owner and name of the project, like `jovanmorisd/forgespace`. Never the code.
</details>

<details><summary>3. What is a commit, and why do we use its name for every file?</summary>

One exact state of the code. With its name, the list and all files belong together, even when somebody pushes something new meanwhile.
</details>

<details><summary>4. What does it mean that <code>Tree</code> is recursive, and why does it stop?</summary>

It uses itself for every folder inside a folder. It stops at a folder that has no folders in it.
</details>

<details><summary>5. What's the difference between CORS and CSP?</summary>

CORS is the lock of the other website: who may read my answers? CSP is our own lock: whom may our pages contact at all?
</details>

<details><summary>6. How could a file freeze the page, and what did we do about it?</summary>

With thousands of quotes that are never closed. The search for the end started again at each one. Now it gives up after 1000 letters.
</details>

<details><summary>7. You open file A and quickly file B. A's answer comes last. Why don't you see it?</summary>

When you open B, the effect of A cleans up and sets `isOld`. Its answer is ignored.
</details>

<details><summary>8. Why does refreshing show the same file again?</summary>

The file is in the address, behind `?file=`.
</details>

<details><summary>9. GitHub says 404. What are the two possible reasons?</summary>

The project doesn't exist, or it's private. GitHub doesn't say which, because that would already give something away.
</details>

## Try it yourself

1. In `lib/paint-code.ts`, add a word to the list of keywords, like `console`. Look at a file. Then take it out again.
2. Change `LONGEST` in `code.tsx` to `1000`. What do you see when you open `lib/plan.ts`?
3. Open the address from `learn.md`, part 1, and find `lib/crypto.ts` in it. How big is it?
