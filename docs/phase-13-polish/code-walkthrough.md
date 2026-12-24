# Phase 13: Code Walkthrough

Read it in this order. Each part needs only the ones before it.

## 1. `components/dialog.tsx`: windows

**`Dialog`**
- `showModal()` can only run when the window is really on the page. So it's in an effect. It's a *layout* effect because of the closing: React runs its clean-up **before** it takes the window away, and only
  then can the browser put the focus back on the button you came from.
- `onClose` also fires when you press `Esc`. So there's one way out, no matter how you close it.
- The X stands last in the code but at the top on the screen. The browser puts the focus on the first field it finds, and that should be the name, not the X.

**`ConfirmDialog`**: "Are you sure?" for everything that throws something away. It sends hidden fields (`values`) to the action. If it fails, the window stays open and says why.

**`useOpen`**: three things in one object: `isOpen`, `open`, `close`.

## 2. `components/menu.tsx`: three dots

- `useId()` makes an id that no other menu on the page has. With ten projects there are ten menus.
- `onClickCapture` closes the menu **before** the item does its work. *Capture* means: on the way down to the button, not on the way back up. The order matters: first the focus goes back to the three dots, then the
  window opens and remembers "I came from there".
- `label` is something like "More for Recipe app". A screen reader would otherwise read "button, button, button".

## 3. `components/icons.tsx`: the small pictures

Every icon is one line of drawing commands. `M` is "lift the pen and go to", `L` is "draw a line to", `a` is "draw a bow". They take the colour of the text around them (`currentColor`), so they work in both modes.
No icon package: we need twelve icons, and those have thousands.

## 4. `components/nav.tsx` and `tabs` in `app/globals.css`: the menu bar

`aria-current` marks the page you're on, as before. New: this link is also called `--here` in CSS, and the pill (`::before`) is tied to it. No JavaScript measures anything. On a phone the icon stands above
the word and the bar gets its own line.

## 5. `app/dashboard/profile.tsx`: the round button

- `[...(name ?? email)][0]` takes the first letter. The three dots split a text into real characters. `name[0]` would cut an emoji in half.
- **Sign out** is still a real form. It works even before our JavaScript has loaded.
- **Edit my details** calls `saveDetails`. The password part reuses `forgotPassword` from Phase 12. There's still only one way to a new password: a link in your mailbox.
- **Delete my account** has its own window, because you have to type a word. The server checks the word again. A window alone protects nothing.

## 6. `app/dashboard/actions.ts`

- `createProject` ends with `redirect` to the new project.
- `deleteProject` now says when it failed. When it worked, it goes to the list: you may have been on the page of the project that's gone.
- `saveDetails` saves the name, and then calls `refreshSession()`. Our pages read your name from the login token, and that's a printed ticket: the old one still shows the old name.

## 7. `lib/use-form-action.ts`: `whenDone`

One new, optional input: a function that runs only if everything worked. That's how a window closes itself after saving, and stays open after a mistake.

## 8. `components/legal-page.tsx` and `components/site-frame.tsx`

`LegalPage` gets a list of sections. From this one list it makes the text **and** the contents on the left, so they can't get out of step. `Facts` shows pairs: what we store, and why.
`SiteHeader` and `SiteFooter` were part of the home page. Now three pages share them.

The texts are the same as before. New in Privacy: that you can choose a name, and where to find **Delete my account**.

## 9. `components/scenes/planets.ts`: light in the dark

The rings always turned, also in dark mode. But metal shows its surroundings (Phase 11), and the surroundings were nearly black. So the rings were black on black. Now:
- `nightRoom` has brighter cards to reflect.
- The sun shines: a `PointLight` inside it lights the rings, and a `Sprite` around it is the glow. A sprite is a flat picture that always turns to the camera.
- `setTheme()` switches both off in light mode.

The still picture `public/planets-dark.webp` was taken again.

## 10. `e2e/`: the browser tests

- New: the name you choose stays after signing in again, and a project is changed and deleted with its three dots.
- The pretend Supabase learned to save a name, and to write Google's name again at every sign-in, like the real one. Otherwise the first test would prove nothing.
- Two tests had to look more exactly. Next.js keeps the page you just left in the background, so an email address was found twice.
