# Phase 2: Google Sign-in

**Goal:** anyone can sign in with their Google account, see a private dashboard, and sign out.

## What was built

| Piece | File | What it does |
|---|---|---|
| Sign-in button | `app/page.tsx` | The landing page button now really signs you in |
| Sign-in / sign-out actions | `app/auth/actions.ts` | Server code that starts Google sign-in, and signs you out |
| Callback | `app/auth/callback/route.ts` | Google sends you back here; we turn the one-time code into a session |
| Error page | `app/auth/error/page.tsx` | Shown if sign-in fails |
| Dashboard | `app/dashboard/page.tsx` | Private page: "Welcome, your name" + Sign out |
| Bouncer | `proxy.ts` | Runs before `/dashboard`: refreshes your session, sends signed-out visitors home |
| Supabase helper | `lib/supabase/server.ts` | Creates a Supabase client that reads and writes the session cookies |
| Settings template | `.env.example` | Shows which settings the app needs (no real values) |
| Privacy & Terms | `app/privacy/page.tsx`, `app/terms/page.tsx`, `components/legal-page.tsx` | Honest pages about what we store; Google needs them before the app can be published |

New packages (exact versions, pinned): `@supabase/supabase-js` 2.120.1, `@supabase/ssr` 0.12.7.

---

## Setup guide (only you can do these, ~30 minutes)

> 🛑 **Money rule:** none of this needs a credit card. If any screen asks for billing, stop and tell Claude.
> 🔒 **Secret rule:** the Google **Client Secret** goes **only** into the Supabase dashboard. Never paste it into chat, code or GitHub.

### Step A: Supabase (database + login service)

1. Go to **supabase.com** → **Start your project** → sign in with **GitHub**. Choose the **Free** plan.
2. Create a project:
   - Name: **`forgespace-dev`**
   - Database password: click **Generate**, then save it somewhere safe (a password manager). We don't need it in code.
   - Region: the one closest to you
3. Create a second project the same way: **`forgespace-prod`**. Use a different generated password.
4. For **each** project, find two values: click **Connect** at the top, or go to **Project Settings → API Keys**:
   - **Project URL**: looks like `https://abcd1234.supabase.co`
   - **Publishable key**: starts with `sb_publishable_`
   Write down which values belong to which project. The `abcd1234` part is called the **project ref**.

### Step B: Google Cloud (the "Sign in with Google" screen)

1. Go to **console.cloud.google.com** and sign in. Create a new project called **ForgeSpace**. **No billing account needed.**
2. Open **Google Auth Platform** (search for it in the top bar) → **Get started**:
   - App name: **ForgeSpace**
   - User support email: your email
   - Audience: **External**
   - Contact email: your email → **Create**
3. **Clients → Create client**:
   - Application type: **Web application**
   - Name: `ForgeSpace web`
   - **Authorized JavaScript origins:**
     - `http://localhost:3000`
     - `https://forgespaceai.vercel.app`
   - **Authorized redirect URIs** (use your two project refs from Step A):
     - `https://<dev-ref>.supabase.co/auth/v1/callback`
     - `https://<prod-ref>.supabase.co/auth/v1/callback`
   - Click **Create**. Copy the **Client ID** and **Client Secret** somewhere temporary.
4. **Audience → Test users → Add users**: add your own Gmail address. While the app is in "Testing", only
   listed test users can sign in. That's enough for local testing.
5. **Branding** (fill these in; Google wants to know who's behind the app before letting anyone sign in):

   | Field | Value |
   |---|---|
   | App name | `ForgeSpace` |
   | User support email | your Gmail |
   | App logo | **leave empty**: a logo makes Google require a slow review |
   | Application home page | `https://forgespaceai.vercel.app` |
   | Privacy policy link | `https://forgespaceai.vercel.app/privacy` |
   | Terms of service link | `https://forgespaceai.vercel.app/terms` |
   | Authorized domains | `forgespaceai.vercel.app` |
   | Developer contact email | your Gmail |

6. **Audience → Publish app**: do this **after** the Phase 2 push, once `/privacy` and `/terms` are live.
   We only ask for name, email and profile picture, so no Google review is needed.
   Google's sign-in screen will say "continue to xxxx.supabase.co". That's normal on the free plan (showing
   "ForgeSpace" there needs a paid custom domain).

### Step C: Turn on Google in Supabase (do this in BOTH projects)

1. **Authentication → Sign In / Providers → Google** → enable. Paste the **Client ID** and **Client Secret** → **Save**.
2. **Authentication → URL Configuration:**

   | | `forgespace-dev` | `forgespace-prod` |
   |---|---|---|
   | Site URL | `http://localhost:3000` | `https://forgespaceai.vercel.app` |
   | Redirect URLs (add) | `http://localhost:3000/**` | `https://forgespaceai.vercel.app/**` |

   The Redirect URLs list is a safety allow-list: Supabase sends people back **only** to these addresses.

### Step D: Your computer (uses `forgespace-dev`)

```powershell
cd C:\dev\ForgeSpace
Copy-Item .env.example .env.local
code .env.local
```
Paste the **dev** Project URL and publishable key, save, then restart `npm run dev`.
`.env.local` is git-ignored, so it never goes to GitHub.

### Step E: Vercel (uses `forgespace-prod`)

Vercel → **forgespace** project → **Settings → Environment Variables**. Add both, for the **Production** environment:
- `NEXT_PUBLIC_SUPABASE_URL` = prod Project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = prod publishable key

They take effect on the next deploy (the Phase 2 push).

---

## Troubleshooting (what actually happened to us)

**"Access blocked: Error 400: redirect_uri_mismatch"**: Google didn't recognize the address Supabase sends
people back to. Fix: Google client → **Authorized redirect URIs** (not JavaScript origins) → add exactly
`https://<project-ref>.supabase.co/auth/v1/callback` → Save → wait ~5 minutes. Click "error details" on
Google's error page to see the exact address that was sent.

**"Access blocked: app has not completed verification"**: you signed in with a Gmail that isn't on the test-user
list while the app is still in "Testing".

---

## Checklist: Phase 2 is done when

- [x] `npm run lint` and `npm run build` pass
- [x] The landing page stays static; only `/dashboard` uses the proxy
- [x] Locally: Sign in with Google → dashboard shows your name → Sign out → back on the landing page
- [x] Opening `/dashboard` while signed out sends you to the landing page
- [x] Same flow works on https://forgespaceai.vercel.app
- [x] `/privacy` and `/terms` exist and are linked from the landing page footer
- [x] Google app published (anyone can sign in, not just test users)
- [x] The Google Client Secret exists only in the Supabase dashboard (not in code, chat or GitHub)

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | OAuth, cookies & sessions, environment variables, async/await, Server Actions, the proxy |
| [code-walkthrough.md](code-walkthrough.md) | Every new file, line by line |
| [design.md](design.md) | The sign-in flow as a diagram, plus security notes |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
