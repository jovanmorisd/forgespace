# Phase 11: The 3D redesign

**Goal:** ForgeSpace should look as good as it works. A live 3D home page, one style for every page, in light and dark, and still fast on a phone.

## What was built

| Piece | File | What it does |
|---|---|---|
| New home page | `app/page.tsx` | Nine sections that show what ForgeSpace does, instead of three cards |
| Paper city | `components/scenes/city.ts` | 12 buildings grow out of a drawing. White paper in light mode, a blueprint with lit windows in dark mode |
| Planet machine | `components/scenes/planets.ts` | A brass model with four planets: plan, board, documents, questions |
| Stage | `components/scenes/stage.ts` | Decides when to draw, follows the theme, gets less sharp on slow devices, cleans up |
| Scene component | `components/scene.tsx` | Loads the 3D code late, and shows a picture where 3D doesn't work |
| Board to try | `components/try-board.tsx` | A small board on the home page that really works, without saving |
| Colours and paper look | `app/globals.css` | Every colour has a name, once for light and once for dark. `card`, `btn-primary`, `link` and so on |
| New frame | `app/dashboard/layout.tsx`, `components/nav.tsx` | The menu stays at the top and marks the page you're on |
| All other pages | `app/dashboard/…`, legal and error pages | Same colours, buttons and font. No 3D that moves, so they stay quick |

New package: `three` 0.187.0 (MIT licence, free). Only for development: `@types/three`. New font: Archivo, delivered by our own site.

**No new secrets, no migration, no setup.** Nothing about keys, login or data changed.

## The two modes

| | Light | Dark |
|---|---|---|
| Background | White `#ffffff` | Night blue, nearly black `#0a1122` |
| City | White buildings, blue lines, daylight | Lit windows and street lamps on a blueprint |
| Planets | Polished brass in a bright room | Gold around a sun that shines (since Phase 13) |

The button in the corner switches while the 3D is running.

## Measured on the finished site

| What | Result |
|---|---|
| Headline visible, computer | 0.4 s |
| Headline visible, simulated phone on slow 4G | 1.0 s |
| City visible, same phone | 3.8 s (you can read and sign in long before that) |
| Extra download for the 3D | 143 KB, only on the home page, only after the text is there |
| Things that jump around while loading | Nearly nothing (0.013, good is below 0.1) |
| Contrast of text | At least 4.6 to 1 everywhere (4.5 is the rule for good readability) |

These numbers come from one computer. A real phone can be faster or slower.

---

## Try it

```powershell
npm run dev
```
Open http://localhost:3000 and:
1. Watch the city grow. Move the mouse. Scroll a little: the city turns.
2. Switch between light and dark.
3. Scroll down, move a task on the example board, and press **Pause** at the planets.
4. Sign in and look at your projects, a plan, the board, the documents and a chat, in both modes.
5. On the same Wi-Fi, look at the live site on your phone after the push.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| A picture instead of the moving city | The browser has no graphics chip to use | In Edge or Chrome: Settings → System → "Use graphics acceleration when available" → on |
| The city is there but stands still from the start | Your system asks for less motion, and we respect that | Windows: Settings → Accessibility → Visual effects → Animation effects → on |
| The 3D looks a bit blurry | The device was too slow, so the stage draws fewer dots | Close other heavy programs and reload |
| A colour is wrong in one mode only | Somebody wrote a fixed colour instead of a name | Use a name from `app/globals.css`, like `text-soft` |

## Checklist

- [x] `npm run lint`, `npm test` (146 tests), `npm run test:browser` (10 tests) and `npm run build` pass
- [x] Every page looked at in light, dark and phone size
- [x] Works without 3D, without JavaScript, with "less motion", and with only a keyboard
- [x] Left and came back 18 times: the scene returns and leaves nothing behind
- [x] Owner: looked at it on localhost
- [x] Live after the push
- [ ] On a real phone

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | How 3D works, colours with names, loading code late, and the JavaScript for it |
| [code-walkthrough.md](code-walkthrough.md) | Every new file, piece by piece |
| [design.md](design.md) | The look and its rules, how a scene starts and stops |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
