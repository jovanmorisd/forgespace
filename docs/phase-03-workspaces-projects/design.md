# Phase 3: Design

## Database

```mermaid
erDiagram
    auth_users ||--o{ workspace_members : "is member via"
    auth_users ||--o{ workspaces : owns
    workspaces ||--o{ workspace_members : has
    workspaces ||--o{ projects : contains
    workspaces {
        uuid id PK
        text name "1-100 chars"
        uuid owner_id FK
        timestamptz created_at
    }
    workspace_members {
        uuid workspace_id PK,FK
        uuid user_id PK,FK
        text role "owner"
        timestamptz created_at
    }
    projects {
        uuid id PK
        uuid workspace_id FK
        text name "1-100 chars"
        text description "max 2000"
        timestamptz created_at
    }
```

Every foreign key is `on delete cascade`.

## The two locks

```mermaid
flowchart LR
    R[Request with<br/>publishable key] --> G{Lock 1: GRANT<br/>may this role reach<br/>this table?}
    G -- anon: no --> X[permission denied]
    G -- authenticated: yes --> P{Lock 2: RLS<br/>is this row in one of<br/>my workspaces?}
    P -- no --> H[row is invisible / unchangeable]
    P -- yes --> OK[allowed]
```

| Table | anon | authenticated |
|---|---|---|
| `workspaces` | ✗ | read own |
| `workspace_members` | ✗ | read own |
| `projects` | ✗ | read / add / edit / delete in own workspaces |
| `delete_my_account()` | ✗ | deletes **only** the caller |

## Signup

```mermaid
sequenceDiagram
    participant G as Google sign-in
    participant A as auth.users
    participant T as Trigger handle_new_user
    G->>A: new user row
    A->>T: after insert
    T->>T: insert workspace "Personal"
    T->>T: insert membership (owner)
```

## Delete my account

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server Action
    participant D as Database
    B->>S: confirm = "DELETE"
    S->>S: Zod check, getClaims
    S->>D: rpc delete_my_account()
    D->>D: delete auth.users row → cascade: workspace, members, projects, sessions
    S-->>B: clear cookies, redirect to /
```

## Server Actions (our "API")

| Action | Input (Zod-checked) | Database call |
|---|---|---|
| `createProject` | name 1–100, description ≤ 2000 | `insert into projects` |
| `deleteProject` | id (UUID) | `delete from projects where id = …` |
| `deleteAccount` | confirm = `DELETE` | `rpc('delete_my_account')` |

## Defense in depth for project names

| Layer | Check |
|---|---|
| Browser | `maxLength={100}`, `required`: convenience only |
| Server Action | Zod: trimmed, 1–100 |
| Database | `check (char_length(name) between 1 and 100)` |

## Not done on purpose (yet)

- **Editing projects**: comes with the Project Planner (Phases 6–7).
- **Project count limits**: Phase 7 adds per-user quotas. Rows are tiny, so there's no free-tier risk yet.
- **Supabase CLI and generated types**: SQL Editor is enough for now; we'll add the CLI when migrations multiply.
