# Phase 13: Polish

**Goal:** the small things that make an app feel finished. One menu bar, one profile button, three dots, and windows that open where you need them.

## What was built

| You asked for | What you get | File |
|---|---|---|
| Privacy and Terms in the new design | The same header, city and footer as the home page, a list of contents, and a switch between the two pages | `components/legal-page.tsx`, `components/site-frame.tsx` |
| The planet machine in dark mode | The sun in the middle is a lamp now, and the metal has a brighter room to reflect. All rings can be seen | `components/scenes/planets.ts` |
| A menu like in your picture | A rounded bar with icons. The blue pill slides to the page you open | `components/nav.tsx`, `components/icons.tsx` |
| A profile at the top right | A round button before the light/dark button: your name, **Edit my details**, **Sign out**, **Delete my account** | `app/dashboard/profile.tsx` |
| Deleting your account in its own window | The window opens, you type DELETE, done | the same file |
| Three dots for projects | **Edit name and description** and **Delete project**, on every card and on the project's page | `components/menu.tsx`, `app/dashboard/forms.tsx` |
| Adding things with a click | **New project**, **Make a plan**, **Add a PDF** and **Connect a key** open a window | `components/dialog.tsx` |

Found along the way, and fixed too:

- The grey pop-ups of the browser ("localhost says…") are gone. All questions look like ForgeSpace.
- If deleting something fails, you now see why. Before, nothing happened.
- A new project opens by itself. Before, you had to look for it in the list.
- The whole project card can be clicked, not only its name.
- Plans, documents, chats and keys have three dots too, instead of a red word next to them.
- The pages "doesn't exist" and "something went wrong" have the new design.
- Dates look the same everywhere: 24 Dec 2026.
- Fields that stand next to each other have the same height.

No new packages, no migration, no new secrets, nothing to set up.

## Your name

Google tells us your name. In **Edit my details** you can choose another one. It stays, also after you sign in again.

The email can't be changed. To change the password we send you a link, as in Phase 12. **This link needs the email setup from Phase 12.** Until then the window says that emails aren't available.

---

## Try it

```powershell
npm run dev
```
Open http://localhost:3000 and:
1. Look at **Privacy** and **Terms** (links at the bottom), in light and dark.
2. Switch to dark and scroll to the planet machine.
3. Sign in. Click through the menu and watch the pill.
4. Press the round button at the top right → **Edit my details** → change your name → **Save**.
5. Make a new project, then use its three dots to rename and delete it.
6. Press **Delete my account**, look at the window, and press **Cancel**.
7. Try a menu and a window with the keyboard only: `Tab`, `Enter`, `Esc`.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| The pill jumps instead of sliding | Your system asks for less motion, or an older browser | Nothing to do. In a very old browser the page you're on is simply blue |
| A menu doesn't open exactly below its button | A browser from before 2026 | Update the browser. Everything in the menu still works |
| "Send me the link" says that emails aren't available | The email setup is still open | Phase 12, Steps A and B |

## Checklist

- [x] `npm run lint`, `npm test` (162 tests), `npm run test:browser` (16 tests) and `npm run build` pass
- [x] Every page, menu and window looked at in light, dark, on a phone and on a very small screen
- [x] Owner: looked at it on localhost
- [x] Live after the push
- [ ] Owner: tried it on the live site, signed in

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | Windows and menus that the browser gives you for free, `children`, and where a name is saved |
| [code-walkthrough.md](code-walkthrough.md) | Every new file, piece by piece |
| [design.md](design.md) | When to use a window, a menu or a page |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
