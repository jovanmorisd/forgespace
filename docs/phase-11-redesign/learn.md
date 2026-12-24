# Phase 11: Learn

## 1. How 3D on a website works

Think of a photo studio. You need four things:

| In the studio | In the code | In our city |
|---|---|---|
| The room with everything in it | **Scene** | the drawing, 12 buildings, trees |
| Lamps | **Lights** | one sun, soft light from the sky, street lamps at night |
| A camera | **Camera** | looks down at the city from the front |
| The photographer | **Renderer** | takes a photo |

A moving picture is just many photos in a row. If you take 60 per second, the eye sees movement. That's called **60 fps** (frames per second).

Each thing in the room is a **mesh**. A mesh is a *shape* plus a *material*:

```ts
const box = new BoxGeometry(1, 2, 1);                            // shape: wide 1, high 2, deep 1
const white = new MeshStandardMaterial({ color: "#fbfbf9" });    // material: what the surface is like
const house = new Mesh(box, white);
scene.add(house);
```

The photos are taken by the **graphics chip** (GPU). Your processor does a few hard things one after another. The graphics chip does thousands of easy things at the same time, and
"what colour is this dot?" is an easy thing. The browser's door to the graphics chip is called **WebGL**. Talking to it directly takes hundreds of lines for one box, so we use the
library **three.js**.

### Why metal needs a room
Metal has almost no colour of its own. It shows what's around it. In an empty room gold looks like brown plastic. So `createRoom` builds a few glowing cards around the planet
machine. You never see them directly, only their reflection. The light mode has a bright room, the dark mode a dark one. The machine itself is the same.

### Why perfect looks fake
Real brass has fingerprints and fine scratches. `createSmudges` draws some, and the material uses that picture to decide where it's shiny and where it's dull.

## 2. Drawing hundreds of things at once

The city has 70 floors, each with 14 columns. That's 980 columns. Asking the graphics chip 980 times "draw one column, please" is slow, because of the asking, not the drawing.

An **InstancedMesh** asks once: "draw this column 980 times, here is a list of places."

```ts
const columns = new InstancedMesh(box, white, 980);
columns.setMatrixAt(0, placeOfTheFirstOne);
```
You know this from databases: one request for 100 rows is faster than 100 requests for one row.

## 3. Not drawing is the best trick

A finished city doesn't move. So why take 60 photos per second of it? The stage only draws when something changed: the city grows, the mouse moves, you scroll, the theme changes.

```ts
function wake() {
  if (!frame && isInView) frame = requestAnimationFrame(draw);
}
```
`requestAnimationFrame` means: "Call this function just before you show the next picture." The browser picks the right moment, and it stops calling when the tab is hidden.

`frame` remembers that a drawing is already ordered. Ten events before the next picture still give one drawing.

## 4. Loading code late

Three.js is big (143 KB zipped). If the page waited for it, everybody would stare at nothing.

```ts
import { Scene } from "three";                  // normal: part of the page from the start
const city = await import("./scenes/city");     // late: downloaded when this line runs
```
The second one is a function call that gives you a **Promise**: the file comes later. That's called **code splitting**.

When does that line run? When the scene is nearly on screen. An `IntersectionObserver` tells us:

```ts
const nearby = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) start();
}, { rootMargin: "400px" });     // already 400 pixels before you see it
nearby.observe(box);
```
You could also ask "where are we now?" on every scroll. The observer is better: the browser does the watching and only calls when the answer changes.

## 5. Colours with names

Before, a grey text looked like this in about 40 places: `text-zinc-600 dark:text-zinc-400`. To change it, you'd have to find them all. Now:

```css
:root               { --soft: #4a5671; }
[data-theme="dark"] { --soft: #a9b7d6; }
```
and everywhere just `text-soft`. A name that starts with `--` is a **CSS variable**. When the theme changes, the variable changes, and everything that uses it follows. Designers call
such names **design tokens**.

The rule: **name a colour after its job, not after its look.** `--soft` works in both modes. A variable called `--darkgrey` that is light in dark mode would be a joke.

`@utility` gives a whole set of styles a name, like `card` or `btn-primary`.

## 6. Cleaning up

React removes the scene when you leave the page. But the graphics memory, the listeners and the planned drawing don't belong to React. If we don't give them back, they pile up. That's a
**memory leak**. Browsers allow only about 16 running 3D scenes, then they kill the oldest.

An effect can return a function, and React calls it when it's time to clean up:

```ts
useEffect(() => {
  const nearby = new IntersectionObserver(…);
  nearby.observe(box);
  return () => nearby.disconnect();     // clean up
}, []);
```

Listeners have a nice trick. Give all of them the same `signal`, and one call removes them all:

```ts
const stop = new AbortController();
addEventListener("scroll", wake, { signal: stop.signal });
addEventListener("pointermove", follow, { signal: stop.signal });
stop.abort();     // both are gone
```

Another trap: the code is still downloading while the visitor already leaves. Then it would start a scene for a page that's gone. That's why there's `isGone`:

```ts
const code = await import("./scenes/city");
if (isGone) return;      // after every await: is this still wanted?
```

## 7. A nice site for everyone

| Someone… | What we do |
|---|---|
| gets dizzy from movement | The system setting "less motion" is respected: one still picture |
| wants to read in peace | The planets have a **Pause** button. The city stops by itself in under 5 seconds |
| can't see | The 3D has `aria-hidden`, so screen readers skip it. The text says everything |
| uses only a keyboard | Everything can be reached with Tab, and you always see where you are |
| has an old computer | A picture instead of 3D |
| has JavaScript off | The same picture, and signing in works |

The last three are also called **progressive enhancement**: first something simple that always works, then the extras for those who can use them.

## 8. JavaScript you met here

**A list becomes objects**
```ts
const buildings = [[1, 2, 5], [3, 4, 8]].map(([x, z, floors], order) => ({ x, z, floors, order }));
// [{ x: 1, z: 2, floors: 5, order: 0 }, { x: 3, z: 4, floors: 8, order: 1 }]
```
`map` turns every item into something new. The second value is the item's number. `({ … })` needs the round brackets, or JavaScript thinks the curly ones are the function's body.

**The rest of 12 in a circle: `%`**
```ts
const next = (column + 1) % 3;   // 0 → 1 → 2 → 0
```
`%` is the remainder of a division. It's perfect for "after the last one comes the first".

**Between two numbers**
```ts
Math.min(Math.max(value, 0), 1);   // never below 0, never above 1
```

**Smooth following**
```ts
view.x += (mouse.x - view.x) * 0.1;
```
Each time, go one tenth of the way that's left. It starts fast and arrives softly. Nearly every smooth camera works like this. In the code, the 0.1 depends on the time that passed, so
that it looks the same on a slow and a fast screen.

**Random, but always the same**
`Math.random()` would build a different city on every visit, and one day an ugly one. `createRandom(7)` gives numbers that look random but come in the same order every time. The 7 is
called a **seed**. Minecraft worlds work the same way.
