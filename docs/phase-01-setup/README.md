# Phase 1: Setup & First Deploy

**Goal:** a blank ForgeSpace app, running on your computer and live on the internet for free.

## What was built

- A Next.js app (version 16.5.3) with TypeScript, Tailwind CSS and ESLint, in `C:\dev\ForgeSpace`
- A ForgeSpace landing page (`app/page.tsx`): a headline, a disabled "Sign in with Google" button and three feature cards
- A **light/dark mode button** at the top right (`components/theme-toggle.tsx`). It follows your computer's setting until you click it, then remembers your choice.
- The page title is now "ForgeSpace" instead of "Create Next App" (`app/layout.tsx`)
- `CLAUDE.md`: rules your Claude Code CLI reads automatically (zero cost, BYOK, docs after every phase)
- `README.md`: how to run the project
- A Git repository, created but with nothing committed yet

## How to run it

```powershell
cd C:\dev\ForgeSpace
npm run dev
```

Open http://localhost:3000. Edit any text in `app/page.tsx`, save, and watch the page update by itself.

## Your steps to put it online (only you can do these)

1. **GitHub account:** sign up at github.com if you don't have one.
2. **Create an empty repository** on GitHub named `forgespace`. Don't add a README, .gitignore or license; we already have them.
3. **Push the code** (Claude will run these with you, after the first commit):
   ```powershell
   git remote add origin https://github.com/YOUR-USERNAME/forgespace.git
   git push -u origin main
   ```
4. **Vercel account:** go to vercel.com and sign up **with GitHub**. Choose the **Hobby** (free) plan.
   **Do not add a credit card.**
5. **Import the project:** in Vercel, click "Add New → Project", pick `forgespace`, and click Deploy. Keep
   all the default settings.
6. You get a free address like `forgespace-xxxx.vercel.app`. From now on, **every `git push` redeploys the site automatically.**

## Checklist: Phase 1 is done when

- [x] `npm run lint` passes (no warnings)
- [x] `npm run build` passes
- [x] http://localhost:3000 shows the ForgeSpace landing page
- [x] The theme button switches light ↔ dark, and the choice survives a page refresh
- [x] The page fits a phone screen (375 px wide) with no sideways scrolling
- [x] The code is on GitHub: github.com/jovanmorisd/forgespace
- [x] The site is live at https://forgespaceai.vercel.app (Hobby plan, no credit card)

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | How websites work, JavaScript & TypeScript basics, Node, npm, Git, Next.js, Tailwind |
| [code-walkthrough.md](code-walkthrough.md) | Every file in the project, explained |
| [design.md](design.md) | Diagrams: how a page reaches your browser, and how deploys work |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
