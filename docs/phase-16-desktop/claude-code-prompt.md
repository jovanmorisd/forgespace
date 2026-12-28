# Phase 16: The Claude Code Prompt

```text
Make the signed-in pages feel like a computer of their own. Read CLAUDE.md, docs/00-project/ and docs/phase-14-appearance/ first.

BUILD
- No bar at the top. The name stands in the corner in 3D letters, right on the background, on the public pages too.
- Profile and light/dark stay in the right corner.
- The menu becomes a dock at the bottom, like on a MacBook: only icons. The one I point at grows and says what it is.
- The background I chose is visible on every page, not only on the projects page.

HOW
- CSS only, no new packages.
- Think of what sits at the bottom already: the message field in the chat, the buttons of a form. The dock must not cover them.
- A finger can't point. Show me what happens on a phone.
- I must be able to read everything on every background.

PROVE IT
- Pictures of every page with every background, in dark, light and on a phone's size. Click from page to page like a real person, don't open each page fresh.
- A browser test that uses the dock.
DO NOT push.
```

## Why this prompt works

- **"Think of what sits at the bottom already"**: a new thing in a fixed place always covers something old.
- **"Click from page to page like a real person"**: this found the worst mistake. Opened fresh, every page looked right. After a click, the window was missing.
