# Phase 1: The Claude Code Prompt

This prompt rebuilds Phase 1 from an empty folder. Read it to learn how to brief an AI coding agent:
**the goal, the constraints, exact steps, what "done" means, and what *not* to do.**

---

```text
You are building Phase 1 of ForgeSpace: a free, public web app that turns software ideas into plans.
The owner is new to JavaScript, so keep everything simple and explain your choices.

GOAL
A blank ForgeSpace app that runs locally and is ready to deploy to Vercel's free Hobby plan.

CONSTRAINTS
- Zero cost: no paid services, never suggest a credit card.
- Windows 11 + PowerShell. Project folder: C:\dev\ForgeSpace (NOT inside OneDrive).
- Before writing Next.js code, read node_modules/next/dist/docs/ for the installed version.

STEPS
1. In C:\dev, run:
   npx create-next-app@latest forgespace --yes --ts --tailwind --eslint --app --use-npm --import-alias "@/*"
2. Replace app/page.tsx with a landing page:
   - Header "ForgeSpace"
   - Headline "Your project's brain." and one sentence about what it does
   - A disabled button "Sign in with Google (coming soon)"
   - Three cards drawn from an array with .map(): Plan, Know, Your key/your model
   - Footer "Free for everyone. Under construction: phase 1 of 10."
   - Works on phone widths (1 column) and desktop (3 columns)
   - A light/dark toggle (icon button, top right). Follow the OS setting until the user picks; save the
     pick in localStorage; set data-theme on <html> from an inline <head> script so there's no flash
     (read node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md first).
     Make Tailwind's dark: variant follow data-theme. No theme library.
3. In app/layout.tsx set the title to "ForgeSpace" and a one-line description.
4. In app/globals.css make body use var(--font-sans) so the Geist font actually shows.
5. Delete unused template images in public/.
6. Replace README.md with how to run the project; add a CLAUDE.md with the project rules.

DONE WHEN
- npm run lint and npm run build both pass
- http://localhost:3000 shows the landing page in light and dark mode

DO NOT
- Add a database, login or any packages. Those come in later phases.
- Commit or push without asking.
```

---

## Why the prompt is written this way

| Part | Why |
|---|---|
| GOAL first | The agent makes better small decisions when it knows the purpose. |
| CONSTRAINTS | Rules it can't guess (zero cost, Windows, the folder) and must never break. |
| Exact command | No room to pick different options than we chose. |
| DONE WHEN | A clear finish line the agent can check itself. |
| DO NOT | Stops the classic AI habit of "helpfully" adding extra things (scope creep!). |
