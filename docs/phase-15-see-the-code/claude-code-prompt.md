# Phase 15: The Claude Code Prompt

First the preview. A new page is easier to judge when you can click it:

```text
I want to see the code of my GitHub project inside ForgeSpace, and later check it against my plan.
Build a preview I can click, with my real repo in it. Say clearly what is real and what is made up. Don't touch the app yet.
```

Then the real thing:

```text
Build step 1, "See the code". Read CLAUDE.md, docs/00-project/ and the Documents page first, and follow its pattern.

BUILD
- A "Code" button in every project. Paste the link of a public GitHub project, and see its files.
- Folders and a search on the left, the open file with line numbers and colours on the right. On a phone below each other.
- The open file is in the address: refresh and Back work.
- A project can have several repos: import, switch, remove, read again.

HOW
- The browser asks GitHub, not our server. Save only "owner/name", never the code.
- Use the exact version (commit) from the list for every file.
- One migration, covered by the existing Row-Level Security. No new packages.
- Code is untrusted: show it only as text.

PROVE IT
- Try it with real projects: a small one, a Python one, and one with more than 30,000 files. Tell me the times.
- Try files that are made to freeze the page.
- Show me every message: typo, private, no internet, too many requests, empty project, picture, huge file.
- A browser test with a pretend GitHub. A stranger must not reach my project's code page.
- Update the Privacy page and the docs.
DO NOT push.
```

## Why this prompt works

- **"Say clearly what is real and what is made up"**: a preview can look finished when nothing works yet.
- **"Follow its pattern"**: the AI reads one good page first and builds the new one the same way.
- **"Try files that are made to freeze the page"**: this sentence found a real mistake. Normal files would never have shown it.
- **"Show me every message"**: most of the work in a good page is in what happens when something goes wrong.
