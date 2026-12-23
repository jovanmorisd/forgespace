# Phase 7: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 122 tests and build pass. Every limit was tried exactly at its edge. |
| Security | All 34 holes opened on purpose are caught. Limits hold when talking to the database directly. |
| Data safety | Edits survive a lost connection. Approving again keeps progress. |
| Found by trying it | After saving, the page showed the old plan (`#…` doesn't load a page). A very long word made the board too wide on phones. Cleaning up the usage log took 6 seconds, now 0.02. |
| Not checked by us | Dragging with a real mouse (our test browser can only imitate it). |
| Known limit | Many Google accounts = many times the limit. The site could be paused, but never costs money. |
| Left for later | Documents (8, 9). Chat doesn't know your plan yet. |

---

## Self-check

<details><summary>1. What does human-in-the-loop mean here?</summary>

The AI only proposes. Your board changes only when you press Approve.
</details>

<details><summary>2. Why is this wrong: <code>plan.summary = "New"; setPlan(plan);</code>?</summary>

It's still the same object, so React sees no difference and doesn't draw. Make a new one: `setPlan({ ...plan, summary: "New" })`.
</details>

<details><summary>3. What does <code>rows.toSpliced(1, 1)</code> give you, and what happens to <code>rows</code>?</summary>

A new list without the second row. `rows` itself stays the same.
</details>

<details><summary>4. A moved card jumps back. What happened?</summary>

Saving failed. `useOptimistic` showed the move early, and when the action ended, the real data was shown again.
</details>

<details><summary>5. Why is approving one function in the database, not four commands from our server?</summary>

All or nothing. If something breaks in the middle, the old board is still there.
</details>

<details><summary>6. Why isn't it enough to check limits in our website's code?</summary>

Signed-in users can talk to the database directly and skip our code.
</details>

<details><summary>7. Why does the request counter run as <code>security definer</code>, but <code>approve_plan</code> doesn't?</summary>

The counter writes to a table users can't touch, or they'd reset it. `approve_plan` only does what you may do anyway.
</details>

<details><summary>8. What is a race condition?</summary>

Two things happen at the same moment and both decide with an old number. Solution: count and check in one step.
</details>

<details><summary>9. The counter is broken. Should AI requests go through?</summary>

No: fail closed. Otherwise breaking the counter would be a way around the limit.
</details>

<details><summary>10. Why does saving still work at 10.5 MB when requests are refused at 10 MB?</summary>

An answer that started just below 10 MB must fit. You already paid for its tokens.
</details>

## Try it yourself

1. Move a card, then turn off your Wi-Fi and move another one. Watch it jump back.
2. Approve a plan, mark a task as done, then edit that task's **title** and approve again. Where is it now, and why?
3. In the SQL Editor on **dev**, run `select * from private.ai_requests;`, then send a chat message and run it again.
