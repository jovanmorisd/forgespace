# Phase 1: Code Walkthrough

Open each file next to this guide.

## The project map

```
ForgeSpace/
├── app/                  ← pages live here (the folder path = the web address)
│   ├── layout.tsx        ← wraps every page: <html>, <body>, fonts, tab title
│   ├── page.tsx          ← the landing page at "/"
│   ├── globals.css       ← site-wide styles and colors
│   └── favicon.ico       ← the little icon in the browser tab
├── components/
│   └── theme-toggle.tsx  ← the light/dark button (a Client Component)
├── public/               ← files served as-is (images). Empty for now.
├── docs/                 ← everything you learn from
├── CLAUDE.md             ← rules for Claude Code (it reads this automatically)
├── AGENTS.md             ← created by Next.js: tells AI agents to read Next.js docs for this exact version
├── package.json          ← project ID card + commands
├── next.config.ts        ← Next.js settings
├── tsconfig.json         ← TypeScript settings
├── eslint.config.mjs     ← linting rules
└── .gitignore            ← what Git must never save
```

---

## `app/page.tsx`: the landing page

```tsx
const features = [
  { title: "Plan", text: "Describe your idea..." },
  ...
];
```
An **array of objects**: the content of the three cards. Keeping the content as data (instead of copying
the card markup three times) means adding a 4th card is one more line.

```tsx
export default function Home() {
  return ( <main> ... </main> );
}
```
A **React component**. `export default` tells Next.js "this is the page for `/`". Because there's no
`"use client"` at the top, it's a **Server Component**: it runs on the server and the browser receives plain HTML.

```tsx
<h1 ...>Your project&apos;s brain.</h1>
```
`&apos;` is how you write an apostrophe (`'`) inside JSX text. The linter insists on it.

```tsx
<button type="button" disabled ...>Sign in with Google (coming soon)</button>
```
`disabled` makes the button unclickable. Phase 2 turns it into the real sign-in button.

```tsx
{features.map((feature) => (
  <div key={feature.title} ...>
    <h2>{feature.title}</h2>
    <p>{feature.text}</p>
  </div>
))}
```
For each item in `features`, draw one card. `{ }` jumps back into JavaScript. `key` gives each card a unique ID for React.

```tsx
className="grid gap-4 sm:grid-cols-3"
```
Tailwind: a grid with gaps, 1 column on phones and 3 columns on wider screens.

---

## `app/layout.tsx`: the frame around every page

```tsx
import { Geist, Geist_Mono } from "next/font/google";
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
```
Loads the Geist font. Next.js downloads it at **build time** and serves it from our own site, so no
request goes to Google when someone visits. That's faster, and better for privacy.

```tsx
export const metadata: Metadata = {
  title: "ForgeSpace",
  description: "Turn software ideas into clear plans...",
};
```
The browser tab title and the description search engines show. `: Metadata` is a **TypeScript type**: it
checks that we only used fields Next.js understands.

```tsx
export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" ...><body ...>{children}</body></html>;
}
```
`children` is "whatever page is being shown". The layout wraps it in `<html>` and `<body>`.

---

```tsx
const themeScript = `(function(){ ... })()`;
...
<html ... suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: themeScript }} />
  </head>
```
The no-flash theme script. As the browser reads the HTML, it runs this tiny script **before painting**: it
uses the saved theme if there is one, otherwise the computer's setting, and writes it onto `<html>` as `data-theme`.
- `dangerouslySetInnerHTML` is React's way of inserting raw code. The name is scary on purpose: never put
  **user-typed** text in it. Ours is a fixed string we wrote, so it's safe.
- `suppressHydrationWarning` tells React: "the script changed `<html>` before you arrived; that's expected, keep it."

---

## `components/theme-toggle.tsx`: the light/dark button

```tsx
"use client";
```
Makes this a **Client Component**: it runs in the browser, because it needs clicks and `localStorage`.

```tsx
function startingTheme() { ... }
```
The same rule as the head script (saved choice, otherwise the computer's setting), written in TypeScript.

```tsx
useLayoutEffect(() => { ... }, []);
```
A React **hook**: "run this once, right after the component appears, before the screen is painted". In
development, React briefly resets `<html>`, wiping the theme; this puts it back. In production it does nothing.

```tsx
function toggle() {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("theme", next);
}
```
On click: flip the theme, show it, remember it. `a ? b : c` is the **ternary** operator, a one-line
if/else: "if `a`, then `b`, otherwise `c`".

```tsx
<svg className="size-5 dark:hidden"> ...moon... </svg>
<svg className="hidden size-5 dark:block"> ...sun... </svg>
```
Both icons are always in the HTML, and **CSS** decides which one shows. That way the server and the browser
produce identical HTML, with no mismatch. `aria-label` gives screen-reader users a name for an icon-only button.

---

## `app/globals.css`: colors and fonts

```css
@import "tailwindcss";
@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));
:root { --background: #ffffff; --foreground: #171717; color-scheme: light; }
[data-theme="dark"] { --background: #0a0a0a; --foreground: #ededed; color-scheme: dark; }
```
- Turns on Tailwind.
- `@custom-variant dark` makes every `dark:` class follow our `data-theme` label instead of only the computer's setting.
- Two color **variables** with light values by default and dark values when `data-theme="dark"`. Classes like `bg-foreground` use them.
- `color-scheme` tells the browser to match scrollbars and form controls to the theme.

Change made in Phase 1: the body font was hard-coded to Arial, so the Geist font never showed. It now uses
`var(--font-sans)` (Geist) and falls back to Arial.

---

## `next.config.ts`: Next.js settings (generated, unchanged)

- `cacheComponents: true`: Next.js 16's way of deciding what can be pre-built and cached. It matters from Phase 2 on.
- `turbopack`: the fast bundler (the tool that packages our code), plus how it processes CSS through Tailwind.

## `package.json`: the ID card

- `dependencies`: needed to **run** the app (`next`, `react`, `react-dom`)
- `devDependencies`: needed only while **building and developing** (TypeScript, ESLint, Tailwind)
- `scripts`: `dev`, `build`, `start`, `lint`. You run them with `npm run <name>`.

## `CLAUDE.md`: rules for Claude Code

When you run `claude` in this folder, it reads this file first. It repeats the project's non-negotiables
(zero cost, BYOK only, encrypted keys, data isolation) and what every phase must finish with. The first
line, `@AGENTS.md`, pulls in the Next.js file below.

## `AGENTS.md`: generated by Next.js

Tells AI agents: "this Next.js version is newer than your training data, so read the docs in
`node_modules/next/dist/docs/` first". Next.js re-adds this file if it's deleted, so we keep it.

## What was deleted

The five template images in `public/` (`next.svg`, `vercel.svg` and others). Nothing uses them anymore, so
there's no reason to ship them.
