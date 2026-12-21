@AGENTS.md

# ForgeSpace rules for coding agents

Read `docs/00-project/project-plan.md` and `docs/00-project/decisions.md` before starting a phase.

## Never break these
- **Zero cost.** Use only free tiers. Never add a paid service, and never suggest adding a credit card.
- **BYOK only.** Every AI call (embeddings included) uses the signed-in user's own key. There is no fallback key.
- **Keys stay secret.** Keys are encrypted at rest, decrypted only on the server, never logged, never sent to the browser.
- **Data isolation.** Every user-data table has `workspace_id` and Row-Level Security that checks `workspace_members`.
- **Validate input** at every API route (Zod).

## Every phase ends with
1. `npm run lint` and `npm run build` pass, and the phase's tests pass.
2. A learning folder `docs/phase-NN-name/` (see `docs/README.md`). The owner is new to JavaScript, so explain in plain words.
3. Updates to `docs/00-project/project-plan.md` (status), `changelog.md` and `learning-progress.md`.

## Owner's machine
Windows 11, PowerShell, Node 24. No large local models (4 GB of GPU memory).
