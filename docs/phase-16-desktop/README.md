# Phase 16: The desktop

**Goal:** the app feels like a computer of its own. Your background is the desktop, every page is a window on it, and the menu is a dock.

## What was built

| Before | Now |
|---|---|
| A bar at the top with the name, the profile button and light/dark | No bar. The **name** stands in the corner, in 3D letters right on your background, also on the home page. Profile and light/dark are in the dock |
| A menu bar with words at the top | A **dock** at the bottom: four pages, and after a thin line the theme and your profile. Point at one: it grows, its neighbours grow a little, and above it stands what it is |
| The background was strong on the projects page and very faint everywhere else | It's strong on **every** page. The text lies on a window, so you can still read it |

Good to know:

- A small dot below an icon shows where you are.
- On a phone you can't point at something. So there the names stand below the icons.
- With the keyboard: press `Tab` until you're in the dock, and the names appear too.
- The background moves on your projects page. On the other pages it stands still, so you can read in peace.
- The page with code gets a wider window.

No new packages, no migration, nothing to set up.

---

## Try it

```powershell
npm run dev
```
Open http://localhost:3000, sign in, and:
1. Move the mouse slowly over the dock.
2. Open all four pages. Look at the corners and at the background.
3. Round button in the dock → **Appearance** → try other backgrounds, and open a project each time.
4. Open a chat and scroll. The field for your message stays above the dock.
5. Make the browser window as narrow as a phone.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| No background | You chose **Plain** | Appearance → choose another one |
| The icons don't grow | You're on a touch screen | That's right: tap them |
| Blurry edges are missing on the dock | A very old browser | Nothing breaks, it's only less pretty |

## Checklist

- [x] `npm run lint`, `npm test` (172 tests), `npm run test:browser` (19 tests) and `npm run build` pass
- [x] Looked at with Forge, Valley, Pond, City, Planets and Blueprint, in dark and light, on two screen sizes and a phone's size
- [x] Text on a window can be read on every background: the contrast is at least 5 to 1, worked out for the brightest and darkest spots
- [ ] Owner: tried it on localhost
- [ ] Live after the push
- [ ] Tried on a real phone

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | How things stay in place on a page, how one element can react to another, and what's different on a touch screen |
| [code-walkthrough.md](code-walkthrough.md) | Every changed file |
| [design.md](design.md) | Why a dock, why windows, and what we gave up |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
