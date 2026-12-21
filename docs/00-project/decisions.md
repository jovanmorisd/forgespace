# Architecture Decisions

Each entry records **what** we decided, **why**, and **what we gave up**. If a decision changes, we add a
new entry and mark the old one "Replaced". We never delete entries; the history is part of the learning.

---

### ADR-001: Zero cost, BYOK only
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** ForgeSpace pays for nothing. Users bring their own AI key for every AI feature, embeddings
  included. No credit card goes on any service.
- **Why:** The owner earns nothing from ForgeSpace and must never get a bill.
- **Trade-off:** Users need a key before AI works. We soften this with a "get a free Gemini key" guide.

### ADR-002: One Next.js app in TypeScript (a "modular monolith")
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Pages and server code live in one Next.js project. No separate Python backend and no
  microservices.
- **Why:** One language and one deploy. Much less to learn as a beginner. Vercel runs it for free.
- **Trade-off:** Python has more AI libraries. If we ever need one, we can add a small separate service.

### ADR-003: Supabase for database, login, storage and vectors
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Use Supabase Postgres + Auth (Google) + Storage + pgvector.
- **Why:** One free service covers four needs. Login and RLS work together out of the box.
- **Trade-off:** The free plan is small (around 500 MB database, to be confirmed in Phase 1), so
  per-user quotas are required.

### ADR-004: Solo workspaces, with a membership table from day one
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Every user gets one private workspace. A `workspace_members` table still exists, and RLS
  checks membership, not ownership.
- **Why:** Teams can be added later without migrating every user's data.

### ADR-005: Call providers directly with the user's key (no gateway service)
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Use the Vercel AI SDK provider packages and pass the user's decrypted key on each call.
  Don't route through a paid gateway service.
- **Why:** A gateway service bills the account holder, which would be the owner. Direct calls bill the
  user's key.
- **Trade-off:** We write our own usage logging. That's also a good learning exercise.

### ADR-006: Encrypt keys with AES-256-GCM; master secret in Vercel env
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** Keys are encrypted before saving. The master secret exists only in Vercel environment
  variables (plus a separate local one for development). Keys are never logged and never sent to the browser.
- **Why:** If the database ever leaked, the keys would still be unreadable.

### ADR-007: No code execution; MCP only for remote servers, later
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** The MVP doesn't run user code and doesn't connect to MCP servers.
- **Why:** Running code safely needs sandboxes. Letting our server call addresses users type in opens an
  attack where users make our server reach internal systems (SSRF). Both come back after the MVP, with protection.

### ADR-008: Two Supabase projects, development and production
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** `forgespace-dev` for building, `forgespace-prod` for real users.
- **Why:** Experiments never touch real user data. The free plan allows 2 projects.

### ADR-009: A learning docs folder for every phase
- **Date:** 2026-12-21 · **Status:** Accepted
- **Decision:** After each phase is built, write `docs/phase-NN-name/` with concepts (JavaScript
  included), a code walkthrough, design, the prompt used, tests and a quiz.
- **Why:** The owner's goal is to understand and explain everything, and to be able to review it later.
