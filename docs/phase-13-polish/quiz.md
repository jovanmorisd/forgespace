# Phase 13: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 162 small tests, 16 browser tests and the build pass |
| Security | No rule was loosened. The server checks everything again, also the typed DELETE |
| Accessibility | Keyboard, `Esc`, focus and names for buttons come from the browser's own parts. A real screen reader was not tried |
| Better than before | Deleting can't fail silently anymore |
| Known limit | The sliding pill and the menu's place need a browser from about 2026. Older ones get a simpler look |
| Known limit | Tested with Edge on one Windows computer. Safari, Firefox and real phones are still open |
| Known limit | Another tab shows your new name only after the next click there |

---

## Self-check

<details><summary>1. What does <code>showModal()</code> do that a box in the middle of the screen doesn't?</summary>

It keeps the keyboard inside, closes with Esc, puts the focus back afterwards, and tells screen readers that a window opened.
</details>

<details><summary>2. What's the difference between a dialog and a popover?</summary>

A dialog blocks the page until you're done. A popover is small, the page stays usable, and a click somewhere else closes it.
</details>

<details><summary>3. What is <code>children</code>?</summary>

Everything between the opening and the closing tag of a component. That's how one Dialog can hold any content.
</details>

<details><summary>4. Why <code>action={deleteChat}</code> and not <code>action={deleteChat()}</code>?</summary>

Without brackets you hand the function over, and it runs when somebody presses Delete. With brackets it would run right away.
</details>

<details><summary>5. Why don't we save your new name as <code>full_name</code>?</summary>

Google writes that line again at every sign-in. Your name would be gone the next day.
</details>

<details><summary>6. Could we save "is an admin" in the same notebook?</summary>

Never. Everybody can write into their own notebook, so everybody could make themselves an admin.
</details>

<details><summary>7. The rings "didn't work" in dark mode. What was really wrong?</summary>

They turned, but nobody could see them. Metal shows its surroundings, and those were nearly black.
</details>

<details><summary>8. The window makes you type DELETE. Why does the server check the word again?</summary>

Anybody can send a request without our window. What the page checks is for comfort, what the server checks is for safety.
</details>

<details><summary>9. There's no plan yet. Why does the page show a dashed box, and not just nothing?</summary>

An empty page looks broken. The box says what will be here, and has the button to start.
</details>

<details><summary>10. Why not <code>toLocaleDateString()</code>?</summary>

It asks the computer it runs on. The server and your laptop could answer differently, and React would complain.
</details>

## Try it yourself

1. In `components/icons.tsx`, look at the path of `add`. Can you turn the plus into a minus?
2. In `app/globals.css`, find `tabs` and change `260ms` to `2s`. Watch the pill. Put it back.
3. Open a window, press `F12`, and look at the `<dialog>` in the page. What happens to it when you close the window?
4. Add a third item "Open the board" to the three dots of a project. Which file do you need?
