# System Architecture

> Diagrams use **Mermaid**. They render on GitHub automatically. In VS Code, install the extension
> "Markdown Preview Mermaid Support", then open the preview with `Ctrl+Shift+V`.

## The big picture

```mermaid
flowchart LR
    U[User's browser] -->|HTTPS| N[Next.js app on Vercel<br/>pages + API routes]
    N -->|SQL, guarded by RLS| DB[(Supabase Postgres<br/>+ pgvector)]
    N -->|sign-in| A[Supabase Auth]
    A --> G[Google]
    A -->|emails with links| M[Gmail]
    U -->|public code, only reading| H[GitHub]
    N -->|user's own key| P[AI providers<br/>OpenAI / Anthropic / Gemini]
    N -->|user's URL + key,<br/>SSRF-guarded| C[Any OpenAI-compatible server<br/>Groq / OpenRouter / FreeLLMAPI / Ollama]
```

**One app, one database.** Everything runs inside the Next.js app. PDFs are read in the user's browser. Only their text reaches our server. Code from GitHub goes straight to the browser and never through our server (ADR-033). Only the server part of the app ever
talks to the AI providers or reads keys. The browser never sees a key.

## How an AI call works (BYOK)

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Next.js server
    participant D as Database
    participant P as AI provider
    B->>S: "Plan my idea" (no key sent)
    S->>S: Who is logged in?
    S->>D: Count this request. Under the limit?
    S->>D: Get this user's encrypted key
    S->>S: Decrypt key in memory (master secret from Vercel env)
    S->>P: Call model with user's key
    P-->>S: Answer (streamed)
    S->>D: Save usage: tokens, time taken, model (never the key)
    S-->>B: Stream answer
```

## How a question about documents works

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Next.js server
    participant P as AI provider
    participant D as Database
    B->>S: "How often do I clean the filter?"
    S->>P: turn the question into numbers (embedding)
    S->>D: the 8 passages with the closest numbers?
    D-->>S: passages with document name and page
    S->>P: question + passages
    P-->>S: "Once a month [2]."
    S-->>B: answer, and passage 2 to check it
```

Details: `docs/phase-09-knowledge-hub-ask/design.md`.

## Data isolation (multi-tenancy)

Every table holding user data has a `workspace_id`. Postgres **Row-Level Security (RLS)** adds an
automatic rule to every query: *only rows from workspaces you're a member of*. Even if our code forgets a
filter, the database refuses to return someone else's rows.

Workspaces are solo for now, but membership is still stored in `workspace_members`, so teams can be
added later without changing the rules.

## Draft data model (finalized phase by phase)

```mermaid
erDiagram
    users ||--o{ workspace_members : "belongs to"
    workspaces ||--o{ workspace_members : has
    workspaces ||--o{ projects : has
    workspaces ||--o{ api_keys : has
    workspaces ||--o{ model_calls : logs
    projects ||--o{ plans : has
    projects ||--o{ tasks : has
    plans |o--o{ tasks : "approved as"
    projects ||--o{ documents : has
    projects |o--o{ chats : "questions about"
    chats ||--o{ messages : has
    documents ||--o{ document_chunks : "split into"
```

| Table | Phase | Holds |
|---|---|---|
| `workspaces`, `workspace_members` | 3 ✅ | Each user's private space and who's in it |
| `projects` | 3 ✅ | Name and description (see `docs/phase-03-workspaces-projects/design.md`) |
| `api_keys` | 4 ✅ | Provider, **encrypted** key, last 4 characters for display, server address for custom servers (see `docs/phase-04-byok-key-vault/design.md`) |
| `model_calls` | 5 ✅ | Every AI call: model, tokens, time, result (see `docs/phase-05-chat-and-usage/design.md`) |
| `chats`, `messages` | 5 ✅, 9 ✅ | Chat history. A chat can belong to a project: then it's about that project's documents, and its answers keep the passages they name (see `docs/phase-09-knowledge-hub-ask/design.md`) |
| `plans` | 6 ✅ | Every generated plan, as one JSON value (see `docs/phase-06-project-planner/design.md`) |
| `tasks` | 7 ✅ | The tasks of an approved plan, for the board (see `docs/phase-07-edit-approve-board/design.md`) |
| `private.ai_requests` | 7 ✅ | How many AI requests a user made this minute and today. Users can't reach it |
| `documents`, `document_chunks` | 8 ✅ | A PDF's name and model; its text in pieces, each with page number and embedding (see `docs/phase-08-knowledge-hub-upload/design.md`) |

## Security layers

1. **Sign-in** (Supabase Auth): Google, or email and password. A password passes through our server on its way to Supabase, which keeps
   only a hash. We never save or log it. A new password needs a fresh link from an email (ADR-030).
2. **RLS** on every table: the database enforces data isolation.
3. **Encrypted keys**: AES-256-GCM, tied to workspace, provider and address. The master secret lives only in Vercel
   environment variables.
4. **SSRF guard** on every request to an AI provider or a user's own server: public `https://` addresses only.
5. **Input checking** with Zod on every Server Action and API route.
6. **Per-user limits**: storage, number of rows, AI requests per minute and day. The database enforces them, so they can't be skipped.
7. **Untrusted text stays text**: AI answers are shown without HTML and images. Answers about documents also have no clickable
   outside links, because a document could trick the model into writing one.
8. **Human approval** before AI output changes your data: a plan reaches the board only when you approve it.
9. **Rules for the browser**: security headers on every page, and login cookies that JavaScript can't read (see `docs/phase-10-launch/design.md`).
