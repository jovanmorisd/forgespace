# Phase 11: Code Walkthrough

Read it in this order. Each part needs only the ones before it.

## 1. `app/globals.css`: the look in one place

- `:root` and `[data-theme="dark"]`: the same list of names with different colours.
- `@theme inline`: tells Tailwind about our names. From `--color-soft` it makes `text-soft`, `bg-soft` and `border-soft`.
- `title`: headlines. `font-stretch: 112%` makes the letters a little wider. That works because Archivo is a **variable font**: one file with every width and weight in it.
- `card`: looks like a sheet of thick paper. The trick is `box-shadow: 0 4px 0 var(--edge)`: a shadow without blur, 4 pixels further down. The eye reads it as the side of the paper.
- `btn-primary`, `btn-quiet`: have the same side. `press` moves the button down when you click, and its side disappears. So it feels like a real button.
- `rise`: the card lies flat and stands up while you scroll to it. `animation-timeline: view()` connects the animation to scrolling, with no JavaScript. `@supports` protects browsers that
  can't do it: they simply show the card.

## 2. `components/scenes/parts.ts`: the toolbox

`thing()` makes a mesh with shadows. `createRoom()` makes the reflections for metal. `createSun()` makes the lamp with shadows. `draw()` hands you a pen, and what you draw becomes a surface.
All pictures on the surfaces are drawn by our own code when the page opens: the blueprint, the windows, the scratches. So there's nothing to download, and our security rules from Phase 10
stay as strict as they were.

## 3. `components/scenes/city.ts`: the paper city

- `buildings`: the only list you need to change to get another city. Each line is a place, a size and a number of floors.
- `drawPlan()` draws the plan, once in white and once in blue. It uses the same list. That's why every building stands exactly on its own outline.
- `build(seconds)` puts every box in place *for this moment*. It doesn't remember anything. Ask for second 2, and you get the city of second 2.
- `easeOut()` goes a little too far and comes back. That makes a floor land with a small bounce.
- `createLitWalls()`: all walls share one picture of a row of windows. `gl_InstanceID` is the number of the box, so every floor starts somewhere else in the row. Otherwise all floors
  would look the same. The line is written in **GLSL**, the language of the graphics chip.
- `fit()`: on a wide screen the city stands on the right, next to the words. On a phone it stands above them and further away.
- `setTheme()`: day and night. Nothing is built again. Only lamps, surfaces and the fog change.
- `move()` returns whether the scene still moves by itself. After the last building it says `false`, and the drawing stops.

## 4. `components/scenes/planets.ts`: the planet machine

- `LatheGeometry` makes the foot. You draw half of the outline, and it's turned around the middle, like on a potter's wheel.
- `createRing()` cuts a circle with a hole out of a plate. `createMarks()` puts lines on it like on a ruler: `i % 10 === 0` finds every tenth.
- Groups inside groups: a planet sits on an arm, the arm on a sloped level, all levels on the tilted axis. If you turn the arm, the planet goes along. That's how a planet can move on a
  tilted path without any mathematics.
- `setTheme()` exchanges the room that the metal reflects, and switches the lamp in the sun on and off (since Phase 13).

## 5. `components/scenes/stage.ts`: the photographer

Both scenes give the same five things back: `scene`, `camera`, `fit`, `setTheme`, `move`. The type `Show` says so. The stage doesn't know what a city is, and the city doesn't know when it's drawn.

- `failIfMajorPerformanceCaveat`: "Only say yes if there's a real graphics chip."
- `draw()` counts slow pictures. After about 20 it draws with fewer dots. That's hardly visible, but much faster.
- `passed` is the time since the last picture. If that's more than half a second, there was a break, and the film goes on where it stopped. Without this, it would jump.
- `MutationObserver` watches `data-theme`. The theme button doesn't need to know that there's a 3D scene.
- `ResizeObserver` watches the size of the box, for example when you turn your phone.
- `stop()` gives everything back.

## 6. `components/scene.tsx`: where React meets 3D

`look` has three values: `waiting`, `live` and `still`. The scene fades in when it's `live`. When anything goes wrong it's `still`, and you see a picture. It's *one* variable with three values
instead of two with yes and no. So "live and still at the same time" can't happen.

The effect does three things: wait until the scene is near, load the code, start. The function it returns undoes all of them.

`<noscript>` is only shown when JavaScript is off.

## 7. `components/still-scene.tsx` and `public/`

Four pictures: two scenes, two modes. Each is in the page twice, and CSS hides the wrong one. Pictures load only when they're visible, so you download just one.

They're photos of our own scenes with a see-through background. **If you change a scene, take them again**, or people without 3D see the old one.

The same picture of the city is on the dashboard.

## 8. `app/page.tsx`: the home page

The texts are lists at the top (`plan`, `planets`, `providers`, `promises`, `questions`), and the page below just shows them. To change a text you don't have to touch the layout.

The page is still a **server component**, prepared once when the site is built. Only `Scene`, `TryBoard` and `ThemeToggle` run in the browser.

Everything it says is true today. The examples say that they're examples.

## 9. `components/try-board.tsx`

A small version of the real board. Two details are for people who don't use a mouse:
- `role="status"`: a screen reader reads out what happened.
- `lastMoved`: when a card moves, React makes a new button in the other column and throws the old one away, and the keyboard focus with it. The `ref` gives it back.

## 10. `components/nav.tsx` and the frame

`usePathname()` tells which page you're on. `aria-current` marks that link, for the eye (Tailwind can use it: `aria-[current=page]:bg-surface`) and for screen readers at the same time.

`<Suspense>` is needed because an address like `/dashboard/chat/…` isn't known when the site is built. Until it's known, the menu is shown without a mark.

## 11. All other pages

The same exchange everywhere, and nothing else:

| Before | Now |
|---|---|
| `rounded-2xl border border-black/10 dark:border-white/15` | `card` |
| `bg-foreground text-background` | `btn-primary` |
| `text-zinc-600 dark:text-zinc-400` | `text-soft` |
| `text-red-600 dark:text-red-400` | `text-danger` |

All names of buttons and fields stayed the same. That's why the nine browser tests from Phase 10 passed without a change. They're the proof that the new look broke nothing.
`components/markdown.tsx` got new colours only: AI answers still can't bring pictures or code.

## 12. The new test in `e2e/forgespace.spec.ts`

It opens the home page, expects the 3D scene *or* its picture, moves a task on the example board, and checks that the keyboard focus stays with the task. Like every browser test, it also fails when a
page throws an error or our security rules had to block something.

The tests now wait up to 10 seconds instead of 5 (`playwright.config.mts`). Six browsers opening a 3D page at the same time can keep a laptop busy, and once a page came just too late. A page that
really hangs still fails.
