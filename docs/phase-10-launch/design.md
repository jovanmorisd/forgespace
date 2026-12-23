# Phase 10: Design

## The map of attacks

```mermaid
flowchart LR
    X[Attacker] -->|1 sneaks code into a page| B[Your browser]
    X -->|2 shows our site inside theirs| B
    X -->|3 tricks the AI with a PDF| M[AI model]
    X -->|4 asks for other people's data| D[(Database)]
    X -->|5 sends 100 requests at once| D
    X -->|6 types an internal address| S[Our server]
    X -->|7 makes 1000 accounts| A[Sign-in]
```

| # | Attack | First wall | Second wall |
|---|---|---|---|
| 1 | Code in a page | React and our Markdown show text, never HTML | CSP: nothing may be sent to other sites. The login cookie can't be read |
| 2 | Our site in a frame, with a fake button on top | `frame-ancestors 'none'` | Deleting an account needs the word DELETE |
| 3 | "Ignore your rules" in a PDF | No clickable outside links in these answers | The model has no tools and sees only your own data |
| 4 | Other people's data | RLS in the database | Ids can't be guessed, and "forbidden" looks like "doesn't exist" |
| 5 | Many requests at once | Counting and checking in one step | A waiting line per workspace |
| 6 | Internal addresses (SSRF) | `guarded-fetch.ts` checks when connecting | No redirects, at most 10 MB per answer |
| 7 | Many accounts | Only Google can create accounts | Limits per user. No credit card: the site stops before it costs anything |

**What we accept:** a determined person with many Google accounts can use up the free plan. Then the site pauses. Preventing that would need a paid service. The runbook says what to do.

## The waiting line

```mermaid
sequenceDiagram
    participant A as Request A (adds 30)
    participant D as Database
    participant B as Request B (adds 30)
    A->>D: add 30 projects
    B->>D: add 30 projects
    A->>D: lock for this workspace?
    D-->>A: yours
    B->>D: lock for this workspace?
    Note over B,D: B waits
    A->>D: count: 30 of 50, fine. Saved, lock is free
    D-->>B: yours
    B->>D: count again: 60 of 50, too many
    D-->>B: undone, "You can have at most 50 projects"
```

Measured on a real Postgres with 20 connections:

| | Before | After |
|---|---|---|
| 20 × 30 projects (limit 50) | 60 saved | 30 saved |
| 20 × 4.9 MB (limit 11 MB) | 24.5 MB saved | 9.8 MB saved |
| 300 mixed requests | none stuck | none stuck |

## How the browser tests are built

```mermaid
flowchart LR
    T[Playwright] -->|clicks and types| E[Edge or Chrome]
    E --> W[ForgeSpace<br/>production build, port 3100]
    W -->|login + data| F[Pretend Supabase, port 54321]
    F --> P[(Real Postgres in memory<br/>our migrations, our RLS)]
    W -->|guard checks the address first| G[Pretend AI, port 3009]
```

Everything runs on your computer. No internet, no account, no key.

## What the headers say

| Header | Meaning |
|---|---|
| `Content-Security-Policy` | What the page may load, and where it may send things |
| `X-Content-Type-Options: nosniff` | Believe the file types we state |
| `X-Frame-Options: DENY` | No frames, for old browsers |
| `Referrer-Policy` | Other sites learn that you come from ForgeSpace, not from which page |
| `Permissions-Policy` | No camera, microphone or location, for anyone |
| `Strict-Transport-Security` | Always https. Vercel adds this one by itself |

## Keeping the database awake

```mermaid
sequenceDiagram
    participant V as Vercel's clock
    participant K as /api/keep-awake (private)
    participant D as Database
    V->>K: every 4 hours
    K->>D: keep_awake()
    D-->>K: the time
    K-->>V: 204 (or 500 if it failed, shown in Vercel)
```
