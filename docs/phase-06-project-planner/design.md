# Phase 6: Design

## From idea to plan

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as /api/plan
    participant D as Database
    participant P as AI provider
    B->>S: project id, key id, model, notes
    S->>S: check input, who is signed in?
    S->>D: load key and project (RLS)
    S->>P: instructions + project + notes
    loop every piece
        P-->>S: a bit of JSON
        S-->>B: a bit of JSON
        B->>B: close open brackets, show the plan so far
    end
    S->>D: log the call
    S->>S: complete? requirements? tasks?
    S->>D: save as a new plan
    B->>S: refresh → the saved plan
```

## The table

```mermaid
erDiagram
    projects ||--o{ plans : has
    model_calls |o--o{ plans : "made by"
    api_keys |o--o{ model_calls : "used by"
    plans {
        bigint id "counts up: the highest is the newest"
        uuid project_id
        uuid workspace_id
        text notes "what you asked to consider"
        jsonb content "the plan"
        bigint model_call_id
    }
```

- **`jsonb`** is Postgres' column type for JSON. The whole plan is one value.
- **No update permission.** A new plan is a new row. The AI can never overwrite an earlier plan.
- **Two-part link** (`project_id` + `workspace_id`), like messages in Phase 5: a plan can't be attached to someone else's project.
- **At most 200,000 bytes**, checked by the database.

## The shape of a plan

```
summary
requirements[]   title, detail, priority (must / should / could)
design
  overview
  stack[]        title, detail
  data[]         title, detail
milestones[]     title
  tasks[]        title, detail, size (small / medium / large)
```
Nearly everything is a `title` with a `detail`. Fewer different fields means fewer mistakes by small models, and one component shows them all.

## What is saved when

| What happened | Usage log | Plan | On the page |
|---|---|---|---|
| Complete plan | ok | saved | the plan |
| Stop, or you leave the page | stopped | – | "wasn't saved" |
| The model's answer is too long for it | ok | – | what arrived + "didn't finish" |
| The model writes something else | ok | – | "no usable plan", and your earlier plan |
| The connection breaks | failed | – | what arrived + "broke off" |
| The provider refuses (401, 429…) | failed + code | – | the reason, and your earlier plan |

"ok" in the log means *the call* worked and used tokens, even if the plan was useless.

## Attack list

| Attempt | Result |
|---|---|
| Plan for someone else's project | "This project doesn't exist anymore". No AI call |
| Use someone else's key | "This key isn't saved anymore". No AI call |
| Not signed in | 401 |
| Attach a plan to someone else's project in the database | Refused by the two-part link |
| Delete everyone's plans (`delete from plans` without a filter) | Only your own rows are touched |
| HTML, image or `javascript:` link inside a plan | Shown as plain text |
| "Ignore your rules" in the project description | At worst a bad plan, for yourself, with your own key |

## Not in this phase

Editing and approving a plan, a task board, limits per user (Phase 7). Chat doesn't know your plan yet.
