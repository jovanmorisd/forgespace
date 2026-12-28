# Phase 16: Code Walkthrough

## 1. `app/dashboard/layout.tsx`: the frame around every page

- There's no bar at the top anymore. The name stands in the left corner, the profile button and light/dark in the right one: `justify-between` pushes them apart.
- The light/dark button has a ground of its own (`bg-background/70`), because a dark leaf or a crack can lie below it.
- `<main>` is now a `window`.
- `<Nav />` stands at the end, because it's at the bottom.

## 2. `components/nav.tsx`: the dock

A list of four pages, each with a name, a short explanation, an icon and a colour. `aria-label` gives screen readers the name. The visible name is only for the eyes (`aria-hidden`), or it would be read twice.

## 3. `app/globals.css`

| Name | What it does |
|---|---|
| `window` | The sheet a page lies on: round corners, a side, a shadow. Without all that when it contains `data-desktop` |
| `dock` | The bar at the bottom |
| `dock-item` | One icon in it: growing, the name above it, the dot, and the version for touch screens |
| `wordmark` | The name in 3D letters. Three sharp shadows, each one pixel lower, look like the side of a thick letter |
| `bottom-bar` | The message field of a chat and the buttons of a form. It covers what's behind it down to the edge, so nothing peeks out next to the dock |
| `wide-page` | More room for a page that says `data-wide` |

## 4. `components/backdrop.tsx`: the background

It got shorter. The layer that made the picture faint is gone. The city stays visible on the other pages too, where it used to be hidden.

On a phone the city and the planets moved up a little, because the top bar is slimmer now.

## 5. `app/dashboard/page.tsx`

One mark: `data-desktop`. This page has no window.

## 6. The test

"The dock leads to every page, and only the projects page has no window" in `e2e/forgespace.spec.ts`: it points at each icon, checks that the name appears, clicks it, and looks whether the window is there.
