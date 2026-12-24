# Phase 11: The Claude Code Prompt

```text
Redesign ForgeSpace. I want a live 3D home page that looks magnificent, and one style for every page, in light AND dark.
Read CLAUDE.md, docs/00-project/, every page, and the browser tests first.

LOOK BEFORE YOU BUILD
- Show me three different 3D directions as a working preview in the browser, outside the project. I choose.
- The 3D must show what the app does. No decoration that could stand on any other website.
- Light means really white, dark means nearly black. Both must look designed, not inverted.

BUILD
- three.js, exact version, at least a week old. Everything from our own address: the security rules stay as they are.
- Text and the sign-in button must be there before the 3D, and sign-in must work without JavaScript.
- Load the 3D late, draw only when something changes, stop off screen, clean up when leaving.
- Name every colour once, for both modes. No fixed colours in the pages.
- The signed-in pages get the same style but no moving 3D: people work there.
- Keep every name, label and behaviour. The existing browser tests must pass WITHOUT being changed.
- Texts: plain words, only what's true today. Examples say that they're examples. No invented numbers or reviews.

FOR EVERYONE
- Phone layout made on purpose, not squeezed. Keyboard, screen reader, contrast of at least 4.5.
- "Less motion" gives a still picture. What moves for more than 5 seconds needs a Pause button.
- Without a graphics chip: a picture.

PROVE IT
- Look at pictures of every page in light, dark and phone size. Name what's ugly and fix it.
- Measure: when text is visible on a slow phone, how big the 3D is, whether anything jumps.
- Leave and come back 18 times: the scene must return, and nothing may pile up.

DO NOT push. I look at it on localhost first.
```

## Why this prompt works

- **"Three directions, I choose"**: taste can't be guessed. A preview costs an hour, a wrong redesign costs days.
- **"Really white, nearly black"**: the first light versions were grey. "Light" means something else to everybody, "white" doesn't.
- **"Must show what the app does"**: otherwise you get a spinning ball. Looks nice, says nothing.
- **"Tests must pass without being changed"**: that's the proof that only the look changed.
- **"Look at pictures … name what's ugly"**: tests can't see. They were green while the planet machine had its foot cut off.
- **"Leave and come back 18 times"**: a browser runs about 16 scenes at once. With fewer rounds, a leak would stay hidden.
