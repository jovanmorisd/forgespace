# Phase 15: Code Walkthrough

Read it in this order. Each part needs only the ones before it.

## 1. `supabase/migrations/20261230000000_project_repos.sql`

A new table, `project_repos`: one row for each repo, with the project it belongs to and a text like `jovanmorisd/forgespace`. The `check` lets only this shape in. A unique index makes sure that a repo is in a project only once, also when
somebody types it with capital letters. Row-Level Security: you only see, add and remove your own. When you delete a project, its rows go with it.

The last three lines are for databases that already have the early version, with one column in `projects`. They take the link along.

## 2. `repoLink` in `lib/validation.ts`

People paste all kinds of links: with `www.`, with `.git` at the end, or from deep inside a project. `repoLink` accepts them, and keeps only owner and name. Everything else is thrown away, so nothing strange ends up in an address we open.

## 3. `lib/github.ts`: the only place that talks to GitHub

- `ask`: sends the request, and turns each problem into a sentence for the user.
- `listFiles`: one request for all files. Zod checks the answer, as with every answer from outside.
- `readFile`: the text of one file. If there's a zero among the first 8000 bytes, it isn't text. Git uses the same trick.
- `linkOnGitHub`: the address for "Open on GitHub".

It runs in the browser. Our server never asks GitHub anything.

## 4. `lib/paint-code.ts` and `components/code-view.tsx`

`paintCode` cuts the code into lines, and each line into pieces: comment, text, keyword, number, or nothing special. `CodeView` turns the pieces into `<span>`s. The colours are in `app/globals.css` under `code-view`.

The code comes from strangers. It's only ever shown as text, never as HTML. The browser test opens a file with `<img src=x onerror=alert(1)>` in it and checks that no picture appears.

The line numbers are made by CSS. So when you copy code, they don't come along.

## 5. `app/dashboard/projects/[id]/code/`

| File | What it does |
|---|---|
| `page.tsx` | Runs on the server. Loads the project and its repos, and shows `Code`, or only the form if there is no repo yet |
| `import-form.tsx` | The form for the link, on the page or in a window. It asks GitHub first, and saves only when that worked |
| `actions.ts` | `importRepo` and `removeRepo`. Checks everything again, because anybody can call an action |
| `code.tsx` | The page with the list and the open file |
| `file-list.tsx` | The folders and the search |

**In `code.tsx`:**
- `Code` knows the repos, the two buttons and which repo you see. `Files` shows one of them. Its `key` is the repo, so switching starts it fresh.
- `attempt` counts up when you press "Read it again" or "Try again". The effect depends on it, so it runs again.
- `file` is worked out, not saved: the one in the address, or else the README, or else the first one.
- `OpenFile` has a `key` made of version and path. Another file means a new `key`, and React starts it fresh. So the text of the old file can never stand under the name of the new one.

**In `file-list.tsx`:**
- `makeTree` turns the flat list (`app/page.tsx`, `lib/log.ts`, …) into folders. It's inside `useMemo`, so it only runs again when the list changes.
- Only open folders are drawn. That's why 37,813 files are no problem.

## 6. Small changes elsewhere

- `next.config.ts`: our pages may now contact two addresses of GitHub (`connect-src`).
- `app/dashboard/layout.tsx`: code needs more room. A page that says `data-wide` gets it.
- `app/privacy/page.tsx`: what we save, and that GitHub sees your visit.

## 7. The tests

- `lib/github.test.ts`: every kind of answer from GitHub, also nonsense.
- `lib/paint-code.test.ts`: the colours are right, not one letter gets lost, and no file can freeze the page.
- `lib/validation.test.ts`: which links count.
- `supabase/tests/rls_isolation.sql`: nothing but "owner/name" can be saved.
- `e2e/forgespace.spec.ts`: the whole way in a real browser, with a pretend GitHub.
