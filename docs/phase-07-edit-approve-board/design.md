# Phase 7: Design

## From proposal to board

```mermaid
stateDiagram-v2
    [*] --> Proposal: the AI writes a plan
    Proposal --> Version: you edit (a new row, the old one stays)
    Version --> Version: edit again
    Proposal --> Board: Approve
    Version --> Board: Approve
    Board --> Board: move tasks
    Board --> Version: want to change a task? edit the plan
```

## Approving

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server Action
    participant D as Database
    B->>S: approve plan 12
    S->>D: approve_plan(12)
    Note over D: all of this, or nothing
    D->>D: load the plan (RLS)
    D->>D: lock the project
    D->>D: remember title → status, delete old tasks
    D->>D: add the plan's tasks, known titles keep their status
    D-->>S: ok
    S-->>B: open the board
```

If a title is on the board twice, the least finished one counts: better to do something twice than to skip it.

## An AI request

```mermaid
flowchart LR
    R[Chat, plan, test a key,<br/>load models] --> C{count_ai_request}
    C -->|over a limit| X[429 + reason<br/>no AI call]
    C -->|can't count| X
    C -->|ok| K[unlock key] --> P[AI provider]
```

## The tables

```mermaid
erDiagram
    projects ||--o{ tasks : has
    plans |o--o{ tasks : "came from"
    tasks {
        bigint id "counts up in the order of the plan"
        uuid project_id
        uuid workspace_id
        bigint plan_id "empty if that plan was deleted"
        text step "Step 1: You can save recipes"
        text title
        text detail
        text size "small, medium, large"
        text status "todo, doing, done"
    }
    ai_requests {
        uuid user_id "one row per user"
        timestamptz minute
        int in_minute
        date day
        int in_day
    }
```

- Users may change only `status` of a task. The text comes from the approved plan.
- `ai_requests` is in the `private` schema, where users have no access at all.
- A project has one board.

## Where the numbers come from

| Shared by everyone (free plan) | What happens when it's used up |
|---|---|
| Supabase: 500 MB database (all our projects together) | Supabase can restrict the project: requests are refused |
| Vercel: 360 GB-hours of memory, 4 hours of computing, 1 million requests per month | Vercel pauses the site, in most cases until 30 days have passed |

(Looked up on 2026-12-23. Providers change these numbers.)

With 10 MB each, about 50 people could fill their space completely. A normal chat needs a few kilobytes, so in practice thousands fit.
If the database gets full anyway: lower the number in `limit_bytes` and `count_ai_request` with a new migration.

## Attack list

| Attempt | Result |
|---|---|
| Approve, edit or move something of someone else's | Not found. Nothing changes |
| Rewrite a task's text directly in the database | Refused: only `status` may change |
| Add 51 projects directly in the database, all at once | Refused, none are added |
| Set the request counter back, delete the usage log | Refused |
| 8 requests at the same moment with 3 left | Exactly 3 get through |
| Send nonsense, 900,000 letters, or a plan without tasks to `savePlan` | Refused, nothing saved |
| HTML or `javascript:` in a task | Shown as plain text |
| Many Google accounts | **Not stopped.** The site could be paused. It can never cost money |

## Not in this phase

Adding or rewording tasks directly on the board (edit the plan and approve it again), your own order inside a column, moving a task to
another step in the editor, sharing a board, chat knowing your plan.
