# Phase 1: Design

No database and no API yet. This phase is about how code gets from your computer to a user's screen.

## From your keyboard to a live site

```mermaid
flowchart LR
    A[You edit code<br/>in VS Code] --> B[git commit<br/>save point]
    B --> C[git push]
    C --> D[GitHub<br/>stores the code]
    D -->|notifies| E[Vercel<br/>npm run build]
    E -->|build passes| F[Live at<br/>*.vercel.app]
    E -->|build fails| G[Old version<br/>stays live]
```

Because a failed build never replaces the live site, a broken build doesn't take ForgeSpace down.

## What happens when someone opens the page

```mermaid
sequenceDiagram
    participant B as Browser
    participant V as Vercel
    B->>V: GET /
    V-->>B: Pre-built HTML + CSS (page.tsx was turned into HTML at build time)
    B->>B: Draw the page
```

The landing page has no data that changes per user, so Next.js builds it **once**, at build time
(the build output shows `○ (Static)`). Serving a pre-built file is the cheapest and fastest thing a server
can do, which matters on a free plan.

## Local vs. online

| | Your computer | Online |
|---|---|---|
| Command | `npm run dev` | Vercel runs `npm run build` |
| Address | http://localhost:3000 | `forgespace-xxxx.vercel.app` |
| Reloads on save | Yes | No, only on `git push` |
| Who can see it | Only you | Everyone |
