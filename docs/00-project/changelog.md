# Changelog

Newest first. One entry per phase or per notable change.

## 2026-12-21: Phase 3, workspaces & projects ✅
- Live. The first deploy showed "workspace wasn't found" because the migration had only been run on dev;
  after running it on prod, everything worked. Added `lib/log.ts` so database errors appear in Vercel → Logs.
- Migration: `workspaces`, `workspace_members`, `projects` with grants + RLS; signup trigger creates a
  "Personal" workspace; `delete_my_account()` (ADR-011). Applied via SQL Editor (ADR-012).
- `supabase/tests/rls_isolation.sql` passes on dev.
- Dashboard: list, create and delete projects; "Delete my account".
- Zod validation + Vitest (7 tests). Privacy page updated.
- Updated `@types/node` to v24 (needed by Vitest; matches Node 24).

## 2026-12-21: Phase 2, Google sign-in ✅
- Live on https://forgespaceai.vercel.app with the `forgespace-prod` Supabase project; Google app published.
- Hit `redirect_uri_mismatch` twice (dev, then prod): each Supabase project's `/auth/v1/callback` must be in
  the Google client's Authorized redirect URIs.
- Supabase Auth with Google (PKCE): sign-in Server Action, `/auth/callback`, `/auth/error`, private `/dashboard`, sign-out.
- `proxy.ts` refreshes the session and guards `/dashboard` only; the landing page stays static.
- Added `/privacy` and `/terms` (moved forward from Phase 3: Google needs them to publish the sign-in app).
- Added `.env.example`; pinned `@supabase/supabase-js` 2.120.1 and `@supabase/ssr` 0.12.7.
- Wrote `docs/phase-02-google-sign-in/`, including the account setup guide.

## 2026-12-21: Plan change
- Moved "custom OpenAI-compatible endpoints" from after the MVP into Phase 4 (ADR-010), so FreeLLMAPI,
  Groq, OpenRouter and Ollama all connect through one URL + key path, with SSRF protection.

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
