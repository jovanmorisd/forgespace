# Phase 6: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 122 tests and build pass. A plan cut at any character is never saved. |
| Security | Someone else's project or key is refused before any AI call. Plans are plain text. RLS tested with 21 holes, plus a separate check for deleting without a filter. |
| Reuse | Chat and planner share one file for keys, streaming and logging. |
| Found by trying it | A stopped plan stayed on screen when opening an older one. Fixed with `key`. |
| Not checked by us | How good the plans are with real models. That depends on the model: try two or three. |
| Left for later | Editing, approval, board, limits (7). Chat doesn't know your plan yet. |

---

## Self-check

<details><summary>1. Why isn't normal text good enough for a plan?</summary>

The page must know which part is a requirement and which is a task, to list them, and later to tick them off.
</details>

<details><summary>2. Is <code>{"title": "Log in"</code> valid JSON?</summary>

No, the closing bracket is missing. `JSON.parse` refuses it completely.
</details>

<details><summary>3. Then how can we show a plan that's still being written?</summary>

`parsePartialJson` closes the text and brackets that are still open. The result is valid and shows what has arrived.
</details>

<details><summary>4. Why don't we use the same trick before saving?</summary>

A plan that was cut off would look finished. Before saving it must be complete without repairs.
</details>

<details><summary>5. Name two things we forgive and two we refuse.</summary>

Forgive: capitals in "MUST", a missing detail, text around the JSON. Refuse: half a plan, a plan without requirements or tasks.
</details>

<details><summary>6. What does <code>.catch("should")</code> do in Zod?</summary>

If the value isn't valid, use "should" instead of failing.
</details>

<details><summary>7. Why does the prompt contain a filled-in example?</summary>

Models copy a form they see much more reliably than one that's only described.
</details>

<details><summary>8. The browser sends the project's id, not its description. Why?</summary>

The server loads it from the database, where RLS makes sure it's yours. What the browser sends could be faked.
</details>

<details><summary>9. What happens when a component's <code>key</code> changes?</summary>

React throws it away with everything it remembered, and makes a new one.
</details>

<details><summary>10. We moved chat's code. How did we know chat still works?</summary>

By running the old tests again and getting the same results.
</details>

## Try it yourself

1. Make the same plan with two different models and compare them. Which one names real tasks, which one gives general advice?
2. Change "5 to 12 requirements" in `lib/plan-prompt.ts` to "exactly 3" and make a new plan. Did the model obey?
3. Add a field `risk` to a requirement in `plan.ts`, but not in the prompt. Run `npm test`. What does the test tell you?
