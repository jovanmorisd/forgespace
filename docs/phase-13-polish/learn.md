# Phase 13: Learn

## 1. A window on top of the page: `<dialog>`

A window looks easy: a box in the middle and a dark layer behind it. The hard part is what you don't see:

| Question | What must happen |
|---|---|
| I press `Tab`. Where do I go? | Only through the window, never to the page behind it |
| I press `Esc` | The window closes |
| It closed. Where is my keyboard now? | Back on the button that opened it |
| I use a screen reader | It says that a window opened, and what it's called |

Many projects install a library for this. The browser can do it alone:

```html
<dialog id="hello">Hi! <button onclick="hello.close()">Close</button></dialog>
<button onclick="hello.showModal()">Open</button>
```
`showModal()` does everything in the table. Copy these lines into a file called `test.html`, open it, and try the keys.

## 2. A small menu: `popover`

The menu behind the three dots is not a window. You can still see and use the page. A click anywhere else closes it. For that there's another helper:

```html
<button popovertarget="more">…</button>
<div popover id="more">Edit, Delete</div>
```
No JavaScript at all. The word in `popovertarget` and `id` must be the same, that's the whole connection.

**How does the menu know where its button is?** CSS can now tie one thing to another. That's called **anchor positioning**:

```css
.menu { position-area: bottom span-left; }     /* below the button, growing to the left */
.menu { position-try-fallbacks: flip-block; }  /* no room below? Then above */
```

The blue pill in the menu bar uses the same idea. The link of the page you're on gets the name `--here`, and the pill sits wherever `--here` is. If `--here` moves, the pill slides there.

## 3. React: a box with a hole

`Dialog` doesn't know what is inside it. It has a hole, and you fill it:

```tsx
<Dialog title="New project" onClose={close}>
  <p>Anything can stand here.</p>
</Dialog>
```
Everything between the two tags arrives in the component as `children`:

```tsx
function Dialog({ title, onClose, children }) {
  return <dialog><h2>{title}</h2>{children}</dialog>;
}
```
That's why one `Dialog` is enough for every window in ForgeSpace, and there are more than ten.

## 4. React: open and closed

A window is open or closed. That's one piece of **state**:

```tsx
const [isOpen, setIsOpen] = useState(false);

<button onClick={() => setIsOpen(true)}>New project</button>
{isOpen && <Dialog …>}
```
`{isOpen && <Dialog/>}` reads: "If it's open, show the window. Otherwise nothing."

When it closes, the window is *gone*, not hidden. What you had typed is gone too. The next time it starts empty. That's what you want when you press Cancel.

We needed this in many places, so it has its own small function, `useOpen()`. A function that starts with `use` and works with state is called a **custom hook**. You know that from Phase 4.

## 5. Giving a function to a component

```tsx
<ConfirmDialog title="Delete this chat?" action={deleteChat} values={{ id }}>
  This can't be undone.
</ConfirmDialog>
```
`deleteChat` has no brackets after it! With brackets you'd *call* it right away. Without them you *hand it over*, and the window calls it later, when somebody presses Delete.

It's like giving someone your phone number instead of calling them.

## 6. Where your name is saved

Supabase keeps a small notebook for every account. Google writes your name into it as `full_name`, and it does that **again at every sign-in**. If we saved your new name in the same place, Google would
overwrite it tomorrow.

So your own name has its own line: `display_name`. When we greet you, we look there first:

```ts
[details?.display_name, details?.full_name].find((name) => typeof name === "string" && !!name.trim())
```
`find` goes through a list and gives you the first one that fits. `!!name.trim()` means: something is left after cutting off the spaces.

**Never use this notebook to decide what somebody may do.** Everybody can write into their own one. A name is fine. "I'm an admin" would be a disaster.

## 7. Dates and computers

`new Date().toLocaleDateString()` asks *this computer* how dates look. Our server might say 12/24/2026 and your laptop 24.12.2026. Then React complains, because the page from the server and the page in the
browser aren't the same.

`toUTCString()` gives the same answer everywhere: `Thu, 24 Dec 2026 18:57:00 GMT`. We cut out the part we need:

```ts
"Thu, 24 Dec 2026 18:57:00 GMT".slice(5, 16)   // "24 Dec 2026"
```
Counting starts at 0, and the letter at the second number isn't included anymore.
