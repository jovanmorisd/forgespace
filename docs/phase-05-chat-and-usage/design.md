# Phase 5: Design

## One question, one answer

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as /api/chat
    participant D as Database
    participant P as AI provider
    B->>S: chat id, key id, model, new message
    S->>S: check input, who is signed in?
    S->>D: load key (RLS), last 40 messages
    S->>S: unlock the key
    S->>P: messages + key (through the guard)
    loop every piece
        P-->>S: piece
        S-->>B: piece
    end
    S->>D: log the call, save question + answer together
    S-->>B: tokens and time
```

## What is saved when

| What happened | Usage log | Chat | On the page |
|---|---|---|---|
| Normal answer | ok | question + answer | answer + numbers |
| Stop after some words | stopped | question + part | part of the answer |
| Stop before the first word | stopped | nothing | your question goes back into the box |
| Provider refuses (401, 429…) | failed + code | nothing | reason, question back in the box |
| Connection breaks halfway | failed | question + part | part + "broke off" |
| Browser closed | stopped | question + part | there when you come back |

Question and answer are always saved **together**, so a chat never has a question without an answer.

## Tables

```mermaid
erDiagram
    workspaces ||--o{ chats : has
    chats ||--o{ messages : contains
    workspaces ||--o{ model_calls : logs
    model_calls |o--o{ messages : "produced"
    api_keys |o--o{ chats : "last used"
    chats {
        uuid id PK
        text title "first 60 characters of the first question"
        text model "last used"
    }
    messages {
        bigint id PK "counts up = the order"
        text role "user or assistant"
        text content
    }
    model_calls {
        bigint id PK
        text status "ok, stopped, failed"
        int error_code "like 429"
        int input_tokens "empty if unknown"
        int output_tokens
        int first_token_ms
        int total_ms
    }
```

| Table | anon | authenticated (own workspace only) |
|---|---|---|
| `chats` | ✗ | read, add, delete; update only key, model and time |
| `messages` | ✗ | read, add. Never changed; deleted with their chat |
| `model_calls` | ✗ | read, add. Never changed or deleted: it's a log |

Deleting a chat keeps the log, because the tokens were used. Deleting the account removes everything.

## Attack list

| Attack | Stopped by |
|---|---|
| Send fake earlier messages ("the assistant already agreed…") | The browser can only send the new message; history comes from the database |
| Use someone else's key or chat id | RLS: it simply isn't found |
| Attach a message to someone else's chat | The database checks chat **and** workspace together |
| A server that sends forever | 10 MB limit, and time limits (2 minutes to start, 1 minute between pieces, 4 min 40 s in total) |
| An error message that repeats the key | The key is cut out before anything is shown |
| Scripts, links or images in an answer | See learn.md §7 |
| Reach private addresses through a custom server | The Phase 4 guard, for every call |

## Known limits (on purpose)

- **Long chats forget their beginning** (more than 40 messages).
- **No rate limit yet**: Phase 7. Until then users only spend their own keys, but they do use our free server time.
- **No project context yet**: chats don't know your projects. That's Phase 6, the Project Planner.
- **A user could add false rows to their own usage log** through the database API. It only fools themselves today; Phase 7 must not rely on it for limits.
- **The chat page downloads some code it doesn't need.** A newer version of the `ai` package fixes that.
