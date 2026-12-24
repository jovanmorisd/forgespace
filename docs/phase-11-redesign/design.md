# Phase 11: Design

## The idea

ForgeSpace turns an idea into a plan and a plan into work. So the opening shows exactly that: **a drawing that becomes a city**. The second scene shows the other half: **many parts that move together**.

A 3D scene that could stand on any other website would be decoration. These two say what the app does.

## The rules of the look

| Rule | Why |
|---|---|
| One material idea: **thick paper**. Cards and buttons have a visible side | It fits the paper city, and you see at once what can be pressed |
| One colour for doing: **blue** | Blue means "you can press this" |
| Gold only in small amounts, red only for danger | If everything shines, nothing does |
| One font (Archivo), wide for headlines, normal for text | One file to load, and still a clear difference |
| Big 3D only on the home page | People come to the other pages to work |
| Every text is at least 4.5 to 1 in contrast | Readable in the sun and for tired eyes |
| No invented numbers, customers or reviews | We have none yet, and lying is a bad start |

## How a scene lives

```mermaid
stateDiagram-v2
    [*] --> waiting: page opens
    waiting --> live: nearly on screen, code loaded, first picture drawn
    waiting --> still: no graphics chip, or loading failed
    live --> still: the graphics chip gives up
    live --> [*]: you leave the page, everything is given back
    still --> [*]
```

## When a picture is drawn

```mermaid
flowchart LR
    M[mouse moves] --> W{already planned,<br/>or off screen?}
    S[you scroll] --> W
    T[theme changes] --> W
    G[size changes] --> W
    W -- yes --> N[do nothing]
    W -- no --> D[draw one picture]
    D --> Q{still moving?}
    Q -- yes --> W
    Q -- no --> E[rest, 0 % work]
```

## What is loaded when

```mermaid
sequenceDiagram
    participant V as Visitor
    participant P as Page
    participant F as 3D files
    V->>P: opens the home page
    P-->>V: text and buttons (0.4 s)
    Note over V: can read and sign in
    P->>F: city is on screen: load three.js and the city
    F-->>V: the city grows
    V->>P: scrolls down
    P->>F: planets are nearly there: load the planets
    F-->>V: the planets turn
```

## The parts and who knows whom

```mermaid
flowchart TD
    page[app/page.tsx] --> scene[scene.tsx<br/>React]
    scene -. loads late .-> stage[stage.ts<br/>when to draw]
    scene -. loads late .-> city[city.ts]
    scene -. loads late .-> planets[planets.ts]
    scene --> still[still-scene.tsx<br/>pictures]
    city --> parts[parts.ts<br/>helpers]
    planets --> parts
    dash[dashboard/page.tsx] --> still
```
`city.ts` and `planets.ts` know nothing about each other, about React or about scrolling. That's why you can add a third scene without touching the first two.

## Security

- Nothing comes from another address: no fonts, models or pictures. The rules from Phase 10 (`default-src 'self'`) didn't have to be loosened.
- The scenes know nothing about you, your keys or your projects.
- three.js has no scripts that run while it's being installed.
