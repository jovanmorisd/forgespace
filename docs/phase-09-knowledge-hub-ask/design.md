# Phase 9: Design

## From question to checked answer

```mermaid
sequenceDiagram
    participant U as Your browser
    participant S as Our server
    participant D as Database
    participant E as Provider of the document's key
    participant M as Provider you chose
    U->>S: question, chat, key and model
    S->>D: count this request, get the chosen key
    S->>D: this chat, its project, its last 40 messages
    S->>D: count one more request, get the document's key
    S->>E: the question (and the one before it)
    E-->>S: embeddings
    S->>D: search_documents(): the 8 closest passages
    D-->>S: text, document name, page
    S->>M: rules + earlier messages + passages + question
    S-->>U: the passages
    M-->>S: "Once a month [2]." (word by word)
    S-->>U: "Once a month [2]."
    S->>D: save question, answer and passage 2
```

`E` and `M` are often the same provider with the same key.

## What decides whether you can trust an answer

```mermaid
flowchart TD
    Q[Question] --> F{Did the search find<br/>the right passage?}
    F -->|no| N[The model should say:<br/>I couldn't find it]
    F -->|yes| R{Did the model<br/>read it correctly?}
    R -->|yes| G[Right answer + number]
    R -->|no| W[Wrong answer + number]
    G --> C[You open the passage and compare]
    W --> C
```
The app can't tell the two lower boxes apart. You can, with one click. That's what the numbers are for.

## The tables

```mermaid
erDiagram
    projects |o--o{ chats : "questions about"
    chats ||--o{ messages : has
    projects ||--o{ documents : has
    documents ||--o{ document_chunks : "split into"
    chats {
        uuid id
        uuid workspace_id
        uuid project_id "NEW, empty for normal chats"
        text title
    }
    messages {
        bigint id
        uuid chat_id
        text content
        jsonb sources "NEW, only the passages the answer names"
    }
```

One entry in `sources`:
```json
{ "number": 2, "name": "manual.pdf", "page": 12, "text": "Rinse the strainer every month…" }
```

Why a **copy** and not only the id of the piece? If you delete the document, the id would point to nothing, and an old answer could never be checked again. Passages have
at most 2000 letters, and there are at most 8 of them.

A chat points to a project with **two** columns, `(project_id, workspace_id)`. So the database itself refuses a chat that points into another workspace.

## Where the numbers come from

| Number | Why |
|---|---|
| 8 passages | About 2,500 tokens. Enough for most questions, small enough for free plans with a limit per minute |
| 1,500 letters of the question are searched | Embedding models read only a limited amount. The *answering* model still gets the whole question |
| 500 letters of the previous question | Enough to know the topic |
| 15 seconds for the search | Somebody is waiting. Indexing may take 60 |
| No search index | Comparing a question with all 3000 pieces a user can have took about 30 ms in our test |
| 2 AI requests per question | Both go to an AI provider, so both count towards 20 per minute and 300 per day |

## Attack list

| Attempt | Result |
|---|---|
| Ask about someone else's project | "No documents that can be searched". No AI call is made for it |
| Call `search_documents` directly with their project id | Nothing found |
| Call it without being signed in | Refused |
| Attach your chat to their project, or move a chat to another project | Refused by the database |
| Continue someone else's chat | Nothing is saved, nothing of theirs is shown |
| Change the passages of a saved answer | Refused: messages can't be changed |
| A PDF text that ends its passage and adds a fake question | Stays inside its JSON quotation marks |
| A tricked model writes a link, an HTML link, an image, or `[1]: https://…` so that our own [1] leads outside | Shown as text with the address. Nothing can be clicked, nothing is loaded |
| A model invents [77] | Stays plain text |
| A provider that repeats your key in its error | The key is cut out of the message |
| The live site with a document from a server on your own computer | Refused, as in Phase 4 |

What stays possible: a tricked or weak model can write something **wrong**. No code can prevent that. That's why each passage can be opened.

## Not in this phase

Summaries of whole documents, questions across several projects, search by exact words (part numbers like "X-4711" are a weak spot of embeddings), sorting the results again with a
second model ("reranking"), showing the page as a picture, using documents in the planner.
