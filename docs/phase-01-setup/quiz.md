# Phase 1: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint and build pass. The page renders in the browser. |
| Simplicity | Card content is data plus `.map()`, not three copies of the same markup. No extra packages were added. |
| Security | `.env*` is git-ignored from day one. There are no secrets yet. Fonts are self-hosted, so visitors' browsers make no calls to Google. |
| Accessibility | Real `<button>`, `<h1>` and `<h2>` elements, so screen readers understand the page. The disabled button says why it's disabled ("coming soon"). |
| Performance | The page is static (pre-built HTML), the cheapest thing to serve on the free plan. |
| Left for later | No tests yet: there's no logic to test. Testing starts with the first real logic (Phase 3/4). |

---

## Self-check

Answer out loud or on paper first, then click to check.

<details><summary>1. Where must a user's AI key live: the frontend or the backend? Why?</summary>

The **backend** (server). Anything in the frontend reaches the browser, and anyone can read it with developer tools (F12).
</details>

<details><summary>2. What does <code>features.map((f) =&gt; f.title)</code> return for our three features?</summary>

`["Plan", "Know", "Your key, your model"]`: a new array with just the titles.
</details>

<details><summary>3. Which file decides what appears at <code>/privacy</code>?</summary>

`app/privacy/page.tsx`. In Next.js, the folder path becomes the web address.
</details>

<details><summary>4. What is the difference between <code>const</code> and <code>let</code>?</summary>

A `const` variable can't be reassigned; a `let` variable can. Use `const` unless you need to change the value.
</details>

<details><summary>5. Why is <code>node_modules</code> never committed to Git?</summary>

It's huge and can be rebuilt exactly from `package.json` + `package-lock.json` with `npm install`.
</details>

<details><summary>6. Why is <code>.env*</code> in <code>.gitignore</code>?</summary>

`.env` files hold secrets (database passwords, encryption keys). Pushing them to GitHub leaks them.
</details>

<details><summary>7. What happens to the live site if a push contains code that doesn't build?</summary>

Vercel's build fails, so the old working version stays live. Nothing breaks for users.
</details>

<details><summary>8. TypeScript: what's wrong with <code>let phase: number = "one";</code>?</summary>

`"one"` is a string, but the variable is typed as a `number`. TypeScript shows an error before you run anything.
</details>

<details><summary>9. Why does JSX use <code>className</code> instead of <code>class</code>?</summary>

`class` is already a keyword in JavaScript (used to define classes), so JSX uses `className`.
</details>

<details><summary>10. Our landing page is a Server Component. What does that mean for the browser?</summary>

It runs on the server (here, once at build time), and the browser just receives finished HTML. That means less JavaScript to download.
</details>

<details><summary>11. Why does the theme button file start with <code>"use client"</code>?</summary>

It needs the browser: clicks, `localStorage` and the `<html>` element. Server Components can't use those.
</details>

<details><summary>12. Is <code>localStorage</code> a safe place to keep a user's AI key? Why or why not?</summary>

**No.** Any JavaScript running on the page can read it, including malicious code from a bad package or an
injected script. Keys stay encrypted on the server (Phase 4). A theme preference is harmless, so it's fine there.
</details>

<details><summary>13. Why does the theme script run in <code>&lt;head&gt;</code> instead of waiting for React?</summary>

To set the theme **before the first paint**. Waiting for React would show a white flash to dark-mode users.
</details>

**Got 10 or more right?** Tick Phase 1 in `docs/00-project/learning-progress.md`. Otherwise, re-read the
matching section of `learn.md`.
