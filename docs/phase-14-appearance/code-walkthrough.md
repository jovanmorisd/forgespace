# Phase 14: Code Walkthrough

Read it in this order. Each part needs only the ones before it.

## 1. `lib/look.ts`: what you chose

- `backdrops`: the list of all seven. The window, the check of a saved value and the types all come from it. An eighth background starts with one line here.
- `saveLook(name, value)`: writes the note on `<html>` and into `localStorage`. The light/dark button uses it now too.
- `putLookBack()`: only needed while developing, where React wipes the notes once.

The same logic stands once more in `app/layout.tsx` as a small script, because it has to run before React exists.

## 2. `components/backdrop.tsx`: which one, and does it move?

**`Backdrop`** sits in `app/dashboard/layout.tsx`, behind everything (`-z-10`). It asks four things: which background, is moving allowed, how many projects, and on which page are we? Then:

- On the projects page it moves. On all others it's paused, and a layer in the page's colour covers most of it (80 %, on a phone 88 %).
- The city isn't thrown away on other pages, only hidden. Otherwise it would be built again each time you come back.
- `useRest`: two minutes without mouse, keyboard or scrolling, and it stands still.

**`ProjectCount`** shows nothing. The projects page knows how many projects there are, and writes that number on `<html>`. That's the shortest way from a page to something in the layout around it.

**`useLook`** reads one of the notes and notices when it changes.

## 3. `components/scene.tsx`: starts and stops a scene

It existed since Phase 11 for the two 3D scenes. New:
- It can start two kinds: *built* ones (`stage.ts`, with three.js) and *painted* ones (`painting.ts`).
- `still` is now any content, not only a picture. The three painted ones use the Blueprint lines there.
- `isPaused`: somebody else decides whether it moves. Without it, the scene has its own Pause button, as on the home page.

## 4. `components/scenes/painting.ts`: the part all three share

- `common`: the GLSL that stands in front of every program: what we tell the chip, `hash`, `noise`, `fbm`.
- `startPainting`: makes the canvas, gives the program to the chip, and draws.

| Problem | What it does |
|---|---|
| The chip needs up to a second to translate a program | It asks again every 50 milliseconds whether it's done. Meanwhile the page works |
| A 4K screen has 8 million points | At most 2.6 million are drawn, and the browser makes the picture bigger |
| A slow computer | After 25 slow drawings it draws less sharp. Still slow? Then it stands still |
| Nothing changes | Then nothing is drawn. That saves battery |
| The graphics chip gives up | `onLost`, and you see the still version |

`spots` is a list with the last 16 places of your mouse. Forge heats them, and Pond makes rings in the water.

## 5. The three paintings

**`forge.ts`**: `cracks` finds the border between the plates. `heat` says how hot a place is: cold at the top left, where the words are, and hot at the bottom right. Dark and light use the same cracks, one with `fire`, the other
with gold.

**`valley.ts`**: seven chains of hills, from the nearest to the farthest. As soon as one covers a point completely, the others behind it are skipped. `mountains()` works out all heights once in JavaScript and hands them over as a
picture. The first version did it for every point, again and again, and that was much too slow.

**`pond.ts`**: fish and leaves are drawn on two flat pictures, with the normal drawing tools of the browser. The shader puts them into the water: shadow on the ground, light nets, waves, reflections.
- `fish.ts`: `swim` moves the backbone, `drawFish` draws the skin around it.
- `lilies.ts`: drawn once for each size of the window.

## 6. `components/blueprint.tsx`: lines only

An ordinary SVG, tilted with CSS. `pathLength="1"` tells the browser "count this line as 1 long, however long it is". So one animation fits every line.

## 7. `app/dashboard/appearance.tsx`: the window

- Seven real radio buttons with pictures around them. So the arrow keys work, and a screen reader says "Forge, 1 of 7".
- Each picture exists for light and for dark. The one you don't need isn't even loaded.
- This window doesn't blur the page behind it, because you want to see what you choose (`dialog` in `app/globals.css`).

## 8. The test in `e2e/forgespace.spec.ts`

Choose Valley, switch the movement off, reload: both are still there. Then it writes nonsense into the browser's notebook, and expects Forge.
