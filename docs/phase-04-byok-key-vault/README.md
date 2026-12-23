# Phase 4: The BYOK Key Vault

**Goal:** a user can connect their own AI key, test it and delete it. The key is stored encrypted and never
shown again. Any OpenAI-compatible server (Groq, OpenRouter, FreeLLMAPI, Ollama) can be connected too, safely.

## What was built

| Piece | File | What it does |
|---|---|---|
| AI keys page | `app/dashboard/keys/page.tsx` | Lists your keys, the form, and how to get a free key |
| Forms | `app/dashboard/keys/forms.tsx` | Connect a key; Test and Delete buttons |
| Server Actions | `app/dashboard/keys/actions.ts` | Add (test, encrypt, save), test, delete |
| Encryption | `lib/crypto.ts` | Locks and unlocks a key with AES-256-GCM |
| SSRF guard | `lib/guarded-fetch.ts` | Lets our server call only public `https://` addresses |
| Key test | `lib/test-key.ts` | Asks the provider "does this key work?", for free |
| Provider list | `lib/providers.ts` | The four kinds of provider |
| Database | `supabase/migrations/20261223000000_api_keys.sql` | The `api_keys` table with both locks |
| Shared form helper | `lib/use-form-action.ts` | Keeps what you typed when there's a problem |
| Shared page frame | `app/dashboard/layout.tsx` | Header and menu for every signed-in page |

**No new packages.** Encryption and the guard use modules that come with Node.js.

**Also fixed on the way** (older problems found while testing):
- Forms no longer lose your text when saving fails.
- If your projects can't be loaded, the page says so. It used to say "No projects yet", which hid the Phase 3 bug.
- A clock warning from Next.js on the signed-in pages is gone.
- Submitting a form after signing out in another tab takes you to the home page instead of an error page.

---

## Setup (your steps)

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**, one after the other:
1. Paste and run `supabase/migrations/20261223000000_api_keys.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

### Step B: Try it on your computer
Your `.env.local` already has a secret called `KEY_ENCRYPTION_SECRET` (made for you, never shown). Restart
`npm run dev` so it's picked up, then open http://localhost:3000/dashboard/keys and connect:
- your FreeLLMAPI: provider "OpenAI-compatible server", address `http://localhost:31415/v1`, key `freellmapi-…`
  (31415 is the Windows app's port; the version started from a terminal uses 3001), or
- a free Gemini key from https://aistudio.google.com/apikey

### Step C: Prod database (`forgespace-prod`)
Run the **same two files** again. Check the project name at the top of the page first!

### Step D: The live site's secret (Vercel)
1. This makes a random secret and copies it, without showing it:
   ```powershell
   node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))" | Set-Clipboard
   ```
2. Vercel → **forgespace** → **Settings → Environment Variables** → add `KEY_ENCRYPTION_SECRET`, paste, choose
   **Production**, turn on **Sensitive**, save.
3. Keep a copy in your password manager. **If it's lost or changed, nobody's saved key can be unlocked anymore**
   and every user has to add theirs again.

> 🔒 Never paste this secret into chat, code or GitHub. And don't reuse the one from your computer.

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Couldn't load your keys" | The `api_keys` table is missing on that database | Run the migration on that project. Vercel → Logs shows `[db] keys: list: PGRST205 …` |
| "ForgeSpace can't store keys right now" | `KEY_ENCRYPTION_SECRET` is missing or wrong | Step D, then redeploy. The log line starts with `[keys] can't encrypt` |
| "This key can't be unlocked anymore" | The secret changed, or the row was edited | Delete the key and add it again |
| "Use a public address that starts with https://" | The live site can't reach your own computer | Use ForgeSpace on your computer, or give the server a public address (a tunnel) |
| "Couldn't reach http://localhost:…" | Nothing is listening on that port: the server is off, or uses another port | Start it, and check the port in its window. This happened to us: FreeLLMAPI was on 31415, not 3001 |
| "No OpenAI-compatible API answered there" | Wrong address | It usually ends in `/v1` |

## Checklist: Phase 4 is done when

- [x] `npm run lint`, `npm test` (77 tests) and `npm run build` pass
- [x] Migration and isolation test pass in a throwaway Postgres; the test also catches 7 holes opened on purpose
- [x] Every flow tried in a real browser with a pretend database: add, wrong key, test, tampered row, delete,
      signed out, secret missing, table missing, phone size
- [x] The live-site guard refuses localhost, private addresses and public names that point at them
- [x] The key never appears in the database, the logs, the page or the files browsers download
- [x] Dev: migration + isolation test, and a real key works on your computer (FreeLLMAPI)
- [x] Prod: migration + isolation test, secret in Vercel
- [ ] Live: a real key works on https://forgespaceai.vercel.app/dashboard/keys

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | Encryption, secrets, status codes, SSRF, Promises, custom hooks, tests you can trust |
| [code-walkthrough.md](code-walkthrough.md) | Every file, piece by piece |
| [design.md](design.md) | Diagrams, the attack list and how each attack is stopped |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
