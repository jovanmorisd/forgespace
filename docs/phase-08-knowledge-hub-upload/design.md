# Phase 8: Design

## From PDF to searchable pieces

```mermaid
sequenceDiagram
    participant U as Your browser
    participant S as Our server
    participant D as Database
    participant P as Your AI provider
    U->>U: read the PDF, split the text
    Note over U: the file stays here
    U->>S: name, pages, pieces (addDocument)
    S->>D: add_document(): all or nothing
    loop until none are left
        U->>S: index document X
        S->>D: next 32 pieces without embedding
        S->>D: count this request, get the key
        S->>P: 32 texts, with your key
        P-->>S: 32 embeddings
        S->>D: save_embeddings()
        S-->>U: 128 left
    end
```

## When something goes wrong

```mermaid
stateDiagram-v2
    [*] --> Indexing
    Indexing --> Indexing: 32 more done
    Indexing --> Waiting: provider says "too many requests"
    Waiting --> Indexing: after a minute
    Waiting --> Paused: still refused after 3 waits
    Indexing --> Paused: Stop, page left, error, lost connection
    Paused --> Indexing: Continue
    Indexing --> Ready: none left
```

Nothing has to be remembered for "Paused": the pieces without an embedding *are* the memory.

## The tables

```mermaid
erDiagram
    projects ||--o{ documents : has
    documents ||--o{ document_chunks : "split into"
    api_keys |o--o{ documents : "indexed with"
    documents {
        uuid id
        uuid project_id
        uuid workspace_id
        text name "manual.pdf"
        int pages
        int pieces
        uuid api_key_id "empty if that key was deleted"
        text model "embeddings of other models don't fit"
    }
    document_chunks {
        bigint id "counts up in the order of the text"
        uuid document_id
        uuid workspace_id
        int page
        text content "at most 2000 characters"
        halfvec embedding "empty until indexed"
    }
```

## Where the numbers come from

| Number | Why |
|---|---|
| 1200 characters per piece | About 300 tokens. The smallest input limit of the models we looked at is 2048 tokens, so Chinese fits too |
| 768 numbers per embedding | Google recommends 768, 1536 or 3072. 768 takes 1.5 KB per piece, 3072 would take 6 KB |
| 32 pieces per request | Stays below limits per minute on free plans, and some servers accept no more |
| 3.1 seconds per request | Our limit is 20 AI requests per minute |
| 4 MB per action | The biggest document we allow, in Chinese (3 bytes per letter), is 3.6 MB. Vercel's limit is 4.5 MB |

(Looked up on 2026-12-23. Providers change these numbers.)

## Attack list

| Attempt | Result |
|---|---|
| Read, index, change or delete someone else's document | Not found. Nothing changes |
| Add a document to someone else's project, or text to their document | Refused by the database |
| Use someone else's key id for your document | Saved, but it never works: the key isn't found. No AI call |
| Rewrite the text of a document directly in the database | Refused: only `embedding` may change |
| 1001 pieces, too long pieces, page 0, a NUL character, nonsense | Refused, nothing saved |
| A 5 MB request | Refused |
| A PDF with a script inside, a file name full of HTML | The script never runs, the name is shown as plain text |
| Embeddings with 5000 numbers, or none, or another length than before | Refused |
| A provider that repeats your key in its error | The key is cut out of the message |
| **Text in a PDF that gives orders to the AI** ("ignore your instructions…") | Harmless now, because nothing reads it yet. **Phase 9 must treat it as untrusted** |

## Not in this phase

Asking questions (Phase 9), scans (needs OCR, turning photos into text), Word files and web pages, changing the model of a document, indexing
while the page is closed, some old Chinese, Japanese and Korean PDFs.
