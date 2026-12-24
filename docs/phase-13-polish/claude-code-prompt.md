# Phase 13: The Claude Code Prompt

```text
Polish the signed-in part of ForgeSpace. Read CLAUDE.md, docs/00-project/ and docs/phase-11-redesign/design.md first.

FIX
- Privacy and Terms don't have the new design yet.
- The rings of the planet machine can't be seen in dark mode. Find out why before you change something.

BUILD
- A menu bar as in my picture: a rounded bar with icons, and a pill on the page I'm on.
- A round profile button before the light/dark button: edit my details, sign out, delete my account.
- Deleting my account opens a window where I type DELETE.
- Three dots on every project: edit, delete. New projects, plans, PDFs and keys open a window.
- Then walk through every page as a user and fix the other small mistakes yourself. Tell me what you found.

HOW
- Use what the browser has: <dialog>, popover, CSS anchor positioning. No new packages.
- One Dialog, one Menu, one set of icons. No browser confirm() anywhere.
- Every window: Esc closes it, the focus goes back, a mistake is shown and nothing typed is lost.
- A name I choose must survive the next sign-in with Google.

PROVE IT
- Look at every page, every open menu and every open window: light, dark, phone, 320 pixels wide.
- Browser tests for the name, the project menu and deleting the account.
DO NOT push.
```

## Why this prompt works

- **"Find out why before you change something"**: it looked as if the rings had stopped. They turned the whole time, black on black. Without this sentence you'd repair the wrong thing.
- **"As in my picture"**: one picture says more than ten sentences about a menu.
- **"Fix the other small mistakes yourself"**: you don't have to find every mistake. But ask for the list, so you know what changed.
- **"Must survive the next sign-in"**: the easy solution works today and is broken tomorrow. Ask about tomorrow.
- **"320 pixels wide"**: that's a small old phone, and also what people see who zoom in a lot.
