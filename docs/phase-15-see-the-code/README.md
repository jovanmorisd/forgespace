# Phase 15: See the code

**Goal:** a project can show its code from GitHub, right next to its plan. Also if it lives in several repos.

This is step 1 of 4. The big idea behind it: ForgeSpace knows your plan. When it can also read your code, it can later tell you whether you really built what you planned.

| Step | What you can do | Status |
|---|---|---|
| **1. See the code** | Paste a GitHub link and look through all files | this phase |
| 2. Ask the code | "Where is the login?" The answer names the file and the line | later |
| 3. Check my plan | The AI compares your tasks with your code and shows the proof | later |
| 4. Private projects | Connect your GitHub account | later |

## What was built

- Every project has a new button: **Code**, next to Documents.
- Paste the link of a **public** GitHub repo and press **Import**. ForgeSpace checks it before it saves it.
- **Import another repo** and **Remove this repo**: a project can have several, for example one for the website and one for the app.
- On the left are all folders and files, with a search. On the right is the file you opened, with line numbers and colours.
- The open file stands in the address of the page. So refreshing, the Back button and a bookmark work.
- **Read it again** gets the newest version, after you pushed something.
- It works for most programming languages, and for big projects too: Next.js with its 37,813 files opened in under five seconds.

Good to know:

- It needs no AI key, and it costs nothing.
- ForgeSpace can only **read**. It can't change anything on GitHub.
- We save the link, never the code. Your browser gets the files straight from GitHub.
- Files over 200 KB and pictures aren't shown here. There's a link to open them on GitHub.
- GitHub allows 60 requests an hour for each internet connection. Reading the list costs one. Opening files doesn't count.

No new packages, no new secrets. **One small migration.**

---

## Set it up

In the Supabase **SQL Editor**, first in `forgespace-dev`, and in `forgespace-prod` **before** you push:

1. Paste and run `supabase/migrations/20261230000000_project_repos.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

If you already ran the early version of that file (with room for one repo), run the new one too. It takes your link along.

## Try it

```powershell
npm run dev
```
Open http://localhost:3000, sign in, open a project, press **Code**, and:
1. Paste `https://github.com/jovanmorisd/forgespace`. You see your own app.
2. Open a few folders and files. Press the Back button of the browser.
3. Type `crypto` into "Find a file".
4. Refresh the page. The same file is still open.
5. **Import another repo** → `https://github.com/pallets/flask`. Switch between the two. Try a link that doesn't exist, too.
6. **Remove this repo**. On GitHub nothing changes.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't load this page" | The migration is missing on that database | Run it there |
| "GitHub can't find this" | A typo, or the project is private | Open the link in a private window. If you see nothing there, it's private |
| "GitHub allows 60 requests an hour" | Many people share your internet connection, or you tried many projects | Wait the minutes it says |
| Your newest change is missing | The list was read before you pushed | Press "Read it again" |

## Checklist

- [x] `npm run lint`, `npm test` (172 tests), `npm run test:browser` (18 tests) and `npm run build` pass
- [x] Tried with real projects: ForgeSpace, Flask (Python), Go's examples and Next.js
- [x] Looked at in dark, light and on a phone's size
- [x] The colours of the code can be read: the contrast is at least 5.6 to 1
- [x] Dev: the new migration (several repos). Checked: the table is there, and signed-out visitors can't read it
- [x] Owner: tried it on localhost
- [x] Prod: migration, **before** the push
- [x] Live after the push
- [ ] Owner: imported a repo on the live site
- [ ] Tried on a real phone

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | Asking another website for data, recursion, patterns that find things in text, and the address as a memory |
| [code-walkthrough.md](code-walkthrough.md) | Every new file, piece by piece |
| [design.md](design.md) | Why your browser asks GitHub and not our server, and what can go wrong |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
