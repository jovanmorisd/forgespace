# Phase 13: Design

## Page, window or menu?

```mermaid
flowchart TD
    Q[Something new to show] --> A{Do you stay there<br/>for a while?}
    A -- yes --> P[A page<br/>plan, board, chat]
    A -- no --> B{Do you have to type,<br/>or decide something?}
    B -- yes --> D[A window<br/>new project, delete?]
    B -- no --> M[A menu<br/>three dots, profile]
```

**One exception:** when there's nothing yet, the form stands on the page. The first plan, the first PDF and the first key don't hide behind a button, because there's nothing else to look at.

## The rules

| Rule | Why |
|---|---|
| One big blue button per page | You see at once what to do next |
| Deleting is always behind three dots, in red, and asks once more | Nobody deletes something by accident |
| The question says what will be gone | "Are you sure?" alone doesn't help you decide |
| Only the account needs a typed word | If everything is hard to delete, people stop reading |
| Buttons that open something have at least 44 × 44 pixels | A thumb is not a mouse |
| A window closes after success and stays open after a mistake | What you typed isn't lost |

## Deleting a project

```mermaid
sequenceDiagram
    participant Y as You
    participant P as Page
    participant S as Server
    participant D as Database
    Y->>P: three dots, Delete project
    P-->>Y: window: "Its plans, board, documents … go with it"
    Y->>P: Delete
    P->>S: deleteProject(id)
    S->>S: signed in? is the id valid?
    S->>D: delete
    D->>D: Row-Level Security: is it yours?
    alt it worked
        S-->>P: go to the list of projects
    else it failed
        S-->>P: a message, and the window stays open
    end
```

## Whose name wins?

```mermaid
flowchart LR
    G[Google, at every sign-in] --> F[full_name]
    E[Edit my details] --> N[display_name]
    N --> W{display_name there?}
    W -- yes --> A[greet with it]
    W -- no --> F
    F --> A
```

No new table and no migration. Both live in Supabase's `user_metadata` and are deleted with the account.

## Security

| Question | Answer |
|---|---|
| Can somebody change another person's name? | No. `updateUser` always means the account that is signed in |
| Can a name contain code? | It's shown as text. React never runs it |
| Is the name used to decide what you may do? | No, and it never may be: everybody can change their own |
| Can a password be changed from the open profile window? | Only by the link in your mailbox. An unlocked laptop isn't enough |
