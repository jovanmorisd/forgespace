# Phase 16: Learn

This phase is almost only **CSS**, the language that says how a page looks.

## 1. Staying in place: `fixed` and `sticky`

Normally everything on a page scrolls. Two words change that:

```css
.dock   { position: fixed;  bottom: 12px; }  /* always there, whatever you scroll */
.header { position: sticky; top: 0; }        /* scrolls along until it reaches the edge, then it stays */
```
The dock is `fixed`. The message field in a chat is `sticky`: it belongs to the window, but never disappears below the dock.

## 2. A number with a name

The dock needs 5.75rem of room at the bottom. Three places must know that. So the number has a name:

```css
:root { --dock: 5.75rem; }
.window     { margin-bottom: var(--dock); }
.bottom-bar { bottom: var(--dock); }
```
Change it once, and everything moves along. This is called a **CSS variable**.

## 3. Growing when you point at it

```css
.dock a       { width: 2.9rem; transition: width 170ms; }
.dock a:hover { width: 4.1rem; }
```
`:hover` means: the mouse is over it. `transition` means: don't jump there, take 170 milliseconds.

And the neighbours? CSS can look to the right with `+`:

```css
.dock a:hover + a { width: 3.45rem; }        /* the one after it */
```
Looking to the left was impossible for 25 years. Now there's `:has()`:

```css
.dock a:has(+ a:hover) { width: 3.45rem; }   /* the one whose next neighbour you point at */
```

## 4. `:has()` can look inside

`:has()` also asks: "Is there something like this in you?" The projects page carries a small mark, `data-desktop`. The frame around all pages looks for it:

```css
.window:has([data-desktop]) { background: none; }
```
So the frame knows that this page needs no window, without any JavaScript.

**A trap we fell into:** Next.js keeps the page you just left in the document, only hidden, so that going back is fast. The rule still found the mark in there, and the next page had no window either. We only saw it in the pictures.
Now the rule skips hidden pages, and a test makes sure that it stays that way.

## 5. A finger isn't a mouse

You can't point with a finger. A design that hides words until you point at something hides them forever on a phone. CSS can ask:

```css
@media (hover: none) { /* a touch screen */ }
```
There the names stand below the icons all the time.

## 6. Letters with a side

A shadow doesn't have to be blurry. Several sharp ones, each a little lower, look like the side of a thick letter:

```css
text-shadow: 0 1px 0 blue, 0 2px 0 blue, 0 3px 0 darkblue, 0 6px 12px #0005;
/*           right down blur                               the last one is the real shadow */
```

## 7. See-through, but readable

```css
background: color-mix(in srgb, var(--background) 90%, transparent);
```
90 % page colour, 10 % of what's behind it. That's enough to feel the picture, and little enough to read the text. The dock has only 60 %, but it blurs what's behind it:

```css
backdrop-filter: blur(18px);
```
