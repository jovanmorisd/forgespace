# Phase 14: Design

## Where your choice goes

```mermaid
flowchart LR
    W[Appearance window] -- saveLook --> H["note on &lt;html&gt;"]
    W -- saveLook --> L[localStorage]
    L -- "next visit, before the first paint" --> H
    H --> C[CSS: room for the picture]
    H --> B[Backdrop: which scene]
    P[Projects page] -- "how many projects" --> H
```

## Does it move?

```mermaid
flowchart TD
    A{Let it move?} -- no --> S[stands still, nothing is drawn]
    A -- yes --> B{Projects page?}
    B -- no --> F[stands still, very faint]
    B -- yes --> C{Anything touched<br/>in the last 2 minutes?}
    C -- no --> S
    C -- yes --> M[moves]
```

## Decisions

| Question | Answer | Why |
|---|---|---|
| Move everywhere? | Only on the projects page | On the other pages you read and type. Movement in the corner of your eye makes that hard |
| Save it in the database? | No, in the browser | It needs no table, no waiting and no request. A dark cellar and a bright office want different things anyway |
| One background for all, or a choice? | A choice, with one at the start | Tastes differ. But a new user shouldn't have to decide anything first |
| Where does the picture of a new user come from? | Forge | It's in the name, and the owner chose it |
| Decoration only? | Cabins and fish count your projects | A picture that knows something about you stays interesting longer |
| Pause button on the page? | No, a switch in the window | A button in the corner would cover the chat's input on a phone |

## Can everybody read it?

We measured the contrast between the words and the worst 1 % of the points behind them. For normal text the rule (WCAG) asks for 4.5 to 1. The first try had 2.6 on one line, on a phone. That line now has the darker text colour.

| Need | Solution |
|---|---|
| I get dizzy from movement | "Let it move" is off if your system asks for less motion |
| I can't see the picture | It's decoration. Screen readers skip it, and nothing important is only in the picture |
| I use the keyboard | Arrow keys choose, `Space` switches the movement, `Esc` closes |

## When something doesn't work

```mermaid
flowchart TD
    S[Start a scene] --> A{Graphics chip there?}
    A -- no --> X[still version]
    A -- yes --> B{Program translated?}
    B -- mistake --> X
    B -- yes --> C[draws]
    C --> D{Too slow?}
    D -- yes --> E[less sharp, in the end: stands still]
    C --> F{Chip gives up?}
    F -- yes --> X
```

## Cost and safety

| Question | Answer |
|---|---|
| Does it cost us anything? | No. The programs are a few kilobytes of text, and the visitor's own chip does the work |
| Does it load anything from another website? | No. Our security rules (CSP) didn't have to change |
| Does our server learn what you chose? | No. The Privacy page says so |
| What if somebody writes nonsense into `localStorage`? | It's compared with our list. Unknown means Forge |
