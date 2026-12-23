# Phase 4: Design

## Adding a key

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server Action addKey
    participant P as AI provider
    participant D as Database
    B->>S: provider, key, (address) over HTTPS
    S->>S: Zod check, then: who is signed in?
    S->>P: GET /models with the key (through the guard)
    P-->>S: 200 / 401 / …
    alt key refused
        S-->>B: what's wrong. Nothing is saved, the form keeps its text
    else key works
        S->>S: encrypt(key, label = workspace + provider + address)
        S->>D: insert scrambled key + last 4 characters
        S-->>B: "Saved." Form is emptied, list is refreshed
    end
```

## Where things live

```mermaid
flowchart LR
    subgraph Vercel
        M[KEY_ENCRYPTION_SECRET]
        A[Server code<br/>key is readable only here,<br/>only for a moment]
    end
    subgraph Supabase
        T[(api_keys<br/>scrambled key,<br/>last 4 characters)]
    end
    M --> A
    A <--> T
    A -->|key in a header| P[AI provider]
    A -->|never the key| B[Browser]
```

## The table

```mermaid
erDiagram
    workspaces ||--o{ api_keys : has
    api_keys {
        uuid id PK
        uuid workspace_id FK "cascade: deleted with the account"
        text provider "google, openai, anthropic, openai-compatible"
        text base_url "only for openai-compatible"
        text encrypted_key "base64: iv + tag + scrambled key"
        text last_four "empty for short keys"
        timestamptz created_at
    }
```

| Table | anon | authenticated |
|---|---|---|
| `api_keys` | ✗ | read / add / delete in own workspaces. **No update**: a key can't be pointed at another server |

## Server Actions

| Action | Input (Zod-checked) | Does |
|---|---|---|
| `addKey` | provider, key (max 1000 visible characters), address for custom servers | test → encrypt → insert |
| `testSavedKey` | id (UUID) | load → decrypt → test |
| `deleteKey` | id (UUID) | delete (RLS limits it to your own) |

## How each provider is asked

| Provider | Address | Key goes in header |
|---|---|---|
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/models` | `x-goog-api-key` |
| OpenAI | `https://api.openai.com/v1/models` | `Authorization: Bearer …` |
| Anthropic | `https://api.anthropic.com/v1/models` | `x-api-key` (+ `anthropic-version`) |
| Custom | `<address>/models` | `Authorization: Bearer …` |

Listing models is free everywhere, so a test never costs the user anything.

## Attack list (threat model)

Before writing code we asked: *how would I abuse this?*

| Attack | Stopped by |
|---|---|
| Steal the database | Keys are AES-256-GCM encrypted; the secret isn't in the database |
| Steal the database, then let ForgeSpace unlock a victim's key from the attacker's own account | The label (AAD): workspace, provider and address must match |
| Change the address of a saved key | No update permission, and the label no longer matches |
| Read another user's keys | RLS + grants (isolation test) |
| Use our server to reach private networks (SSRF) | `guardedFetch`: `https` only, address checked while connecting, no redirects |
| Freeze or flood our server with a slow or endless answer | 10-second limit; we read the status and hang up |
| Smuggle extra headers in through the key (`\r\n`) | Only visible characters are allowed |
| Hide a password or key in the address, which we store readable | Addresses with `?`, `#` or `@` are refused |
| Find keys in logs or error messages | We never log or show unknown errors; keys are never in URLs |
| Submit before JavaScript has loaded, so the key lands in the address bar | `method="post"` on the form |

## Known limits (on purpose)

- **No rate limit yet.** A signed-in user could press "Test" very often. Per-user limits come in Phase 7.
- **Changing the master secret** makes all saved keys unreadable. Users then add them again. That's fine for a free app;
  a bigger one would re-encrypt everything with the new secret.
- **Saved keys can't be edited.** Delete and add again. That keeps the label trick simple and safe.
- **The scrambled key is readable by its own owner** through Supabase's API. Harmless: it's useless without the secret.
