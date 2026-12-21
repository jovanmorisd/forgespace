# Changelog

Newest first. One entry per phase or per notable change.

## 2026-12-21: Phase 1, setup ✅
- Live at https://forgespaceai.vercel.app (Vercel Hobby, auto-deploys on push to `main`).
- Renamed the free address from `forgespace-nine.vercel.app` to `forgespaceai.vercel.app` (the final address; Google sign-in in Phase 2 will be registered to it).
- Moved the project out of OneDrive to `C:\dev\ForgeSpace` (OneDrive struggles with `node_modules`).
- Created a Next.js 16.5.3 app with TypeScript, Tailwind CSS 4 and ESLint.
- Added the ForgeSpace landing page, page title, `CLAUDE.md` rules and a project README.
- Added a light/dark mode toggle (follows the OS until chosen, remembered, no flash on load).
- Removed unused template images.
- Wrote `docs/phase-01-setup/`.

## 2026-12-21: Planning
- Settled the product direction: ForgeSpace as the "project brain".
- Decided: zero cost, BYOK only, public release on Vercel, solo workspaces first.
- Planned 10 phases (one per day) for the MVP; GitHub, agents and MCP moved to after the MVP.
- Created the project docs: plan, tech stack, architecture, decisions, learning progress.
