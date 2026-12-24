# Phase 14: The Claude Code Prompt

First the previews. Never let an AI build something you can only judge by looking at it, without looking at it first:

```text
I want a background on the signed-in pages, like on the home page. Show me previews before you add anything.
Make three that are very different from each other. Use my real pages, in light and dark, so I can judge if I can still read.
```

Then the real thing:

```text
Build all previews into ForgeSpace. Read CLAUDE.md, docs/00-project/ and docs/phase-11-redesign/ first.

BUILD
- "Appearance" in the profile menu: a window with a small picture of each background, and a switch for the movement.
- Forge is the one at the start. A click counts at once, and this device remembers it.
- The backgrounds are on every signed-in page. They move only on the projects page.
- In Valley every project is a cabin, in Pond a fish.

HOW
- Plain WebGL2 for the painted ones. No new packages, nothing from other websites, no looser security rules.
- One file per background, one shared file for what they have in common.
- Draw nothing when nothing changes. Never freeze the page while the graphics chip prepares.
- No graphics chip, lost graphics chip, slow computer, less motion: show me what happens in each case.

PROVE IT
- Measure the contrast of the words on every background, light, dark and on a phone. At least 4.5 to 1.
- Measure how often it draws: on the projects page, on another page, and with the movement off.
- A browser test: my choice is still there after a reload, and nonsense in localStorage does no harm.
DO NOT push.
```

## Why this prompt works

- **"Very different from each other"**: without it you get three times the same idea in other colours.
- **"Use my real pages"**: a background alone is always pretty. The question is what happens when text lies on it.
- **"Measure"**: "looks readable to me" isn't a proof. The measurement found three weak spots that nobody had seen.
- **"Show me what happens in each case"**: most people test on a fast computer. Your visitors have others.
