# Phase 1: Learn

Read this slowly. Try the small examples. You don't need to memorize anything; aim to understand.

---

## 1. How a website works

When you type an address into a browser:

1. The browser asks the internet "where is `forgespace.vercel.app`?" and gets back the address of a computer (a **server**).
2. The browser sends that server a **request**: "please give me the page at `/`".
3. The server sends back a **response**: HTML (the content), CSS (how it looks) and JavaScript (what it does).
4. The browser draws the page.

- **Frontend** = what runs in the browser (what you see and click).
- **Backend** = what runs on the server (the database, secrets, AI calls).

> **Why it matters for ForgeSpace:** users' AI keys must live only on the **backend**. Anything sent to the
> browser can be read by anyone who opens the browser's developer tools.

---

## 2. HTML, CSS, JavaScript in one minute

```html
<h1>Your project's brain.</h1>                  <!-- HTML: what's on the page -->
<h1 style="color: red">Hello</h1>               <!-- CSS: how it looks -->
<button onclick="alert('Hi!')">Click</button>   <!-- JavaScript: what it does -->
```

---

## 3. JavaScript basics

You can try any of this right now: open Chrome, press `F12`, click **Console**, paste a line and press Enter.

### Variables: a name for a value
```js
const appName = "ForgeSpace";   // const = can't be reassigned (use this by default)
let phase = 1;                  // let = can change later
phase = 2;
```

### Types of values
```js
"hello"            // string (text)
42                 // number
true / false       // boolean
null               // "nothing here, on purpose"
undefined          // "nothing was set"
```

### Arrays: ordered lists
```js
const providers = ["Gemini", "OpenAI", "Groq"];
providers[0];        // "Gemini"  (counting starts at 0!)
providers.length;    // 3
```

### Objects: values grouped by name
```js
const feature = { title: "Plan", text: "Describe your idea..." };
feature.title;       // "Plan"
```

Our landing page has **an array of objects**: `features` in `app/page.tsx`.

### Functions: reusable steps
```js
function greet(name) {
  return "Hello, " + name;
}
greet("world");      // "Hello, world"

// Arrow function: a shorter way to write the same thing
const greet2 = (name) => "Hello, " + name;
```

### Template strings: text with values inside
```js
const phase = 1;
`Phase ${phase} of 10`;   // "Phase 1 of 10"  (note the backticks ` `)
```

### `.map()`: turn every item in a list into something else
```js
const numbers = [1, 2, 3];
numbers.map((n) => n * 2);           // [2, 4, 6]

const features = [{ title: "Plan" }, { title: "Know" }];
features.map((f) => f.title);        // ["Plan", "Know"]
```
**This is exactly how our page draws three cards from the `features` list.**

### Modules: `import` and `export`
Each file is a **module**. A file can `export` things so other files can `import` them:
```js
// math.js
export function add(a, b) { return a + b; }

// other.js
import { add } from "./math";
add(2, 3);   // 5
```
`export default` marks the file's **main** thing. Next.js looks for the `export default` in `page.tsx`.

---

## 4. TypeScript: JavaScript with labels

TypeScript lets you say what **type** a value should be. The editor then warns you **before** you run the code.

```ts
let phase: number = 1;
phase = "two";        // ❌ error: a string can't go where a number belongs

function greet(name: string): string {
  return "Hello, " + name;
}
greet(42);            // ❌ error: 42 isn't a string
```

Files ending in `.ts` are TypeScript. Files ending in `.tsx` are TypeScript **plus** JSX (see below).
Usually you don't need to write types at all, because TypeScript **figures them out** (`const appName = "ForgeSpace"` is known to be a string).

---

## 5. Node.js and npm

- **Node.js** runs JavaScript **outside** the browser, on your computer or on a server. Next.js needs it.
- **npm** downloads packages (code other people wrote) and runs project commands.

| File / folder | What it is |
|---|---|
| `package.json` | The project's ID card: its name, the packages it needs, and its commands (`scripts`) |
| `package-lock.json` | The **exact** versions installed, so everyone gets the same thing. Never edit it by hand. |
| `node_modules/` | The downloaded packages (huge). It's never committed to Git; `npm install` rebuilds it. |

`npm run dev` runs the `"dev"` script from `package.json`, which is `next dev`.

> **Why we left OneDrive:** `node_modules` has tens of thousands of files. OneDrive tries to upload all of them.

---

## 6. React: build pages from components

A **component** is a function that returns what should appear on the screen. React uses **JSX**, which looks like HTML inside JavaScript:

```tsx
function Card() {
  return <div className="card">Hello</div>;
}
```

Things that differ from HTML:
- `className` instead of `class` (because `class` already means something in JavaScript)
- `{ }` switches back to JavaScript inside JSX: `<h2>{feature.title}</h2>`
- When you draw a list with `.map()`, each item needs a unique `key` so React can tell them apart

---

## 7. Next.js: React plus a server and a folder-based router

Next.js adds the parts React doesn't have: a server, and pages created from folders.

**The `app/` folder is the router.** The folder path becomes the web address:

| File | Address |
|---|---|
| `app/page.tsx` | `/` |
| `app/privacy/page.tsx` | `/privacy` (we add this in Phase 3) |

- `layout.tsx` wraps **every** page (the shared `<html>` and `<body>`, fonts, the page title).
- **Server Components** (the default) run on the server, so the browser receives finished HTML. Our landing page is one.
  Later we'll add **Client Components** for things you click and type into.

---

## 8. Tailwind CSS: style with class names

Instead of writing separate CSS files, you add small ready-made classes:

```tsx
<h1 className="text-4xl font-semibold">  // big, semi-bold text
<div className="rounded-2xl border p-5">  // rounded corners, a border, padding
```
- `sm:` means "on screens at least small-tablet wide": `sm:grid-cols-3` gives 3 columns on wider screens and 1 column on phones.
- `dark:` means "when the computer is in dark mode".

---

## 8b. Light and dark mode: how the button works

Four small ideas work together:

1. **A label on the page.** We put `data-theme="dark"` or `data-theme="light"` on the `<html>` tag.
   The CSS says "when `data-theme` is dark, use dark colors", and Tailwind's `dark:` classes follow the same label.
2. **Memory in the browser.** `localStorage` is a small notebook each website gets in your browser:
   ```js
   localStorage.setItem("theme", "dark");   // write
   localStorage.getItem("theme");           // read → "dark"
   ```
   It survives refreshes and restarts. It's fine for a preference like this, but **never** for secrets: any
   JavaScript on the page can read it.
3. **Asking the computer.** `matchMedia("(prefers-color-scheme: dark)").matches` is `true` when Windows is set to dark mode.
   We use it when you haven't picked a theme yet.
4. **No flash.** If we waited for React to load before setting the theme, a dark-mode user would see a
   white flash first. So a tiny script in `<head>` sets the label **before the page is painted**.

### Client Components: when a component needs the browser

Our landing page is a **Server Component**. A button that reacts to clicks has to run **in the browser**,
so `theme-toggle.tsx` starts with:
```tsx
"use client";
```
That line makes it a **Client Component**: its code is sent to the browser. Rule of thumb: use Server
Components by default, and Client Components only for the parts people click or type into.

### `try { } catch { }`: plan for failure
```js
try {
  localStorage.setItem("theme", "dark");
} catch {
  // Some private-browsing modes block storage. Do nothing; the button still works for this visit.
}
```
`try` runs the code. If anything inside throws an error, `catch` runs instead of crashing the page.

---

## 9. Git: save points for your code

| Word | Meaning |
|---|---|
| **repository (repo)** | A project folder that Git tracks |
| **commit** | A save point with a message: "Phase 1: landing page" |
| **branch** | A separate line of work (`main` is the main one) |
| **push** | Upload your commits to GitHub |
| `.gitignore` | Files Git must never save: `node_modules`, `.env*` (secrets!), `.next` |

> **Security habit:** `.env*` is in `.gitignore`. Secrets go in `.env.local` on your machine and in Vercel's
> settings online, **never** in Git. Phase 2 is the first time we use this.

---

## 10. Deploying with Vercel

**Deploy** = put your app on a server so anyone can open it. Vercel watches your GitHub repo: every push
triggers a fresh `npm run build` and a new live version, all for free on the Hobby plan.

**Linting** (`npm run lint`) = an automatic code reviewer that catches common mistakes.
**Building** (`npm run build`) = turning your code into an optimized version for production. If the build fails, Vercel won't deploy it, which is a safety net.
