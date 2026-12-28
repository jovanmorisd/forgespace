# Phase 16: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 172 small tests, 19 browser tests and the build pass |
| Security | Nothing changed |
| Speed | The background is still drawn only when something moves, and that's on one page |
| Accessibility | Keyboard, names for screen readers and contrast checked. A real screen reader was not tried |
| Known limit | Tested with Edge on one Windows computer. Real phones, Safari and Firefox are still open |

---

## Self-check

<details><summary>1. What's the difference between <code>fixed</code> and <code>sticky</code>?</summary>

`fixed` is always at the same place of the screen. `sticky` scrolls along until it reaches its edge, and then it stays.
</details>

<details><summary>2. Why does the height of the dock have a name?</summary>

Several places need it. With `--dock` you change it once, and all of them follow.
</details>

<details><summary>3. How does the icon to the left of the mouse know that it should grow?</summary>

`:has(+ a:hover)`: "I'm the one whose next neighbour you point at."
</details>

<details><summary>4. Why did some pages have no window at first?</summary>

Next.js keeps the page you left in the document, hidden. Our rule still found its mark. Now it skips hidden pages.
</details>

<details><summary>5. Why are there words in the dock on a phone?</summary>

You can't point with a finger, so the names would never appear.
</details>

<details><summary>6. How does the window know that the projects page doesn't want one?</summary>

The page carries the mark `data-desktop`, and the frame looks for it with `:has()`.
</details>

## Try it yourself

1. In `app/globals.css`, change `4.1rem` in `dock` to `6rem`. Move the mouse over the dock. Then change it back.
2. Change `90%` in `window` to `50%`, and open a plan with the Forge background. Can you still read it?
