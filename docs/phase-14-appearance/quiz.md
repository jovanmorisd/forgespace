# Phase 14: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 162 small tests, 17 browser tests and the build pass |
| Security | No rule was loosened. The saved value is checked against our list |
| Speed | On a 144 Hz screen the page keeps its 145 pictures a second. The background is drawn about 48 times a second, and not at all when it stands still |
| Accessibility | Keyboard and contrast checked. A real screen reader was not tried |
| Known limit | Valley has room for 8 cabins, Pond for 12 fish |
| Known limit | Your choice doesn't travel to your other devices |
| Known limit | Tested with Edge on one Windows computer. Real phones, Safari and Firefox are still open. How much battery it needs was not measured |

---

## Self-check

<details><summary>1. What question does a shader answer?</summary>

"You are this point of the screen. What colour are you?" The graphics chip asks it for every point, thousands at the same time.
</details>

<details><summary>2. Why does <code>hash</code> always give the same number for the same place?</summary>

The picture is drawn again about 50 times a second. With real chance every point would change each time, and everything would flicker.
</details>

<details><summary>3. Where is your choice saved, and who can see it?</summary>

In `localStorage`, in your own browser. Our server never gets it.
</details>

<details><summary>4. Why do we check the saved value against a list?</summary>

Anybody can write anything there, and an old version of the app may have left something we don't know anymore.
</details>

<details><summary>5. Why is there a small script at the top of the page, and not just React?</summary>

It runs before the first paint. With React you'd see the wrong look for a moment.
</details>

<details><summary>6. Why does it stand still on the chat page?</summary>

You read and type there. Movement next to the text disturbs you, and drawing needs battery.
</details>

<details><summary>7. What do you see on a computer without a graphics chip?</summary>

A still picture of the city or the planets, or the Blueprint lines. Everything else works as always.
</details>

<details><summary>8. How does the pond know that you have a new project?</summary>

The projects page writes the number on `<html>`. The background watches that note and adds a fish.
</details>

<details><summary>9. The first Valley was much too slow. What was the mistake?</summary>

It worked out the shape of the mountains for every point, again and again. But mountains don't change. Now they're worked out once.
</details>

<details><summary>10. Why real radio buttons and not just seven pictures you can click?</summary>

Radio buttons already know the arrow keys, and tell screen readers which one is chosen. We'd have to build all of that ourselves.
</details>

## Try it yourself

1. In `components/scenes/forge.ts`, find `vec3 fire`. Swap the first and the third number. What colour is your lava now?
2. In `components/scenes/fish.ts`, add a coat to `coats`: a green fish. Which project gets it?
3. In `lib/look.ts`, move `pond` to the top of the list. What changes in the window? What doesn't, and why?
4. Press `F12` → **Application** → **Local storage**. Change `backdrop` to `hello` and reload.
