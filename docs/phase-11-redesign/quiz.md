# Phase 11: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 146 small tests, 10 browser tests and the build pass. The nine older browser tests didn't need a change. |
| Speed | The text is there before the 3D. The other pages don't load three.js at all. |
| Security | No rule was loosened. AI answers go through the same component as before. |
| Accessibility | Keyboard, contrast, less motion, Pause, no 3D and no JavaScript were tried. A real screen reader was not. |
| Found by looking | The planet machine's foot was cut off, the light mode was grey, "paste it above" was wrong once the form stood next to it. No test noticed. |
| Known limit | Tested on one Windows computer with Edge. Real phones, Safari and Firefox are still open. |
| Known limit | If a scene changes, the four still pictures must be taken again by hand. |

---

## Self-check

<details><summary>1. Which four things does every 3D scene need?</summary>

A scene, lights, a camera and a renderer. The room, the lamps, the camera and the photographer.
</details>

<details><summary>2. What are the two parts of a mesh?</summary>

A shape (geometry) and a material (what the surface is like).
</details>

<details><summary>3. Why are there cards around the planet machine that nobody sees?</summary>

Metal shows its surroundings. Without something to reflect, gold looks like brown plastic.
</details>

<details><summary>4. Why one InstancedMesh and not 980 columns?</summary>

Asking the graphics chip is the slow part. One request with a list of 980 places is much faster than 980 requests.
</details>

<details><summary>5. The city is finished and you don't move the mouse. How many pictures per second are drawn?</summary>

None. Drawing starts again when something changes.
</details>

<details><summary>6. What's the difference between <code>import x from "y"</code> and <code>await import("y")</code>?</summary>

The first is part of the page from the start. The second is downloaded when that line runs, and gives you a Promise.
</details>

<details><summary>7. Why is there <code>if (isGone) return;</code> after the <code>await</code>?</summary>

While the code was downloading, you may have left. Without this line, a scene would start for a page that isn't there anymore.
</details>

<details><summary>8. Why is a colour called <code>--soft</code> and not <code>--grey</code>?</summary>

It's named after its job. The job is the same in both modes, the look isn't.
</details>

<details><summary>9. Why does <code>look</code> have three values instead of two variables with yes and no?</summary>

Two variables allow four combinations, and one of them is nonsense: live and still at the same time. With one variable that can't happen.
</details>

<details><summary>10. Why doesn't the city use <code>Math.random()</code>?</summary>

It would look different on every visit, and nobody could say how. With a seed you get the same "random" numbers each time.
</details>

<details><summary>11. Someone gets dizzy from animations. What do they have to do on our site?</summary>

Nothing. Their system says "less motion", and we show a still picture.
</details>

<details><summary>12. All tests are green. Is the design good?</summary>

You don't know. Tests can't see. Somebody has to look at it.
</details>

## Try it yourself

1. In `components/scenes/city.ts`, change the 13 in the first building to 25 and save. The city rebuilds itself. Put it back.
2. In the same file, set `COLUMNS` to 4. What does a cheap building look like?
3. In `app/globals.css`, change `--accent` in both lists to a green. See how many places follow. Put it back.
4. Press `F12` → **Network** → JS, reload the home page, and scroll down slowly. Watch when the planets are loaded.
5. In `components/scenes/planets.ts`, add a fifth planet to the list. Which colour, size and distance fit?
