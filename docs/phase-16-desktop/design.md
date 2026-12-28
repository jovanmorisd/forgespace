# Phase 16: Design

```mermaid
flowchart TB
    B[Your background: fills the whole screen] --> W[Window: the page you're on]
    B --> D[Projects page: no window, it's the desktop]
    W --> K[Dock: always on top, at the bottom]
    D --> K
```

## Decisions

| Question | Answer | Why |
|---|---|---|
| Icons only? | Yes, with the name when you point at one | The owner wanted it like on a MacBook. The menu is out of the way, and four icons are quickly learned |
| And on a phone? | Icons with small names | Without a mouse nobody could find out what they mean |
| Colours for the icons? | One for each | You find a colour faster than a shape. They're the colours of the planets on the home page |
| How strong is the background? | Full, on every page | The owner chose it, so he wants to see it |
| How can I still read? | Every page lies on a window that's 90 % opaque | A faint picture was the old answer. It made every background look the same |
| Does it move everywhere? | No, on the projects page only | Movement next to a text is tiring. It would be one line to change |
| A bar at the top? | No | It cut a piece off the background |
| Profile and light/dark in the dock? | No, in the right corner | The owner tried both, and liked the corner more. So the dock is only for going somewhere |
| Do the corners scroll along? | Yes | Without a bar behind them, they would lie on top of the text |
| A library for the dock? | No, about 120 lines of CSS | It has nothing to calculate that CSS can't do |

## What we gave up

- About 90 pixels at the bottom of the screen.
- Words in the menu. Somebody who sees the app for the first time has to point at the icons once.

## Accessibility

| Need | Solution |
|---|---|
| I use the keyboard | `Tab` reaches the dock, and the name appears |
| I use a screen reader | Every icon has its name, and the current page is marked |
| Movement makes me dizzy | If your system asks for less motion, nothing grows slowly |

## Cost

Nothing. The background is drawn by your own graphics chip, and it stands still on most pages.
