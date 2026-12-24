# Phase 12: Sign in with email and password

**Goal:** people without a Google account can use ForgeSpace too. A real sign-in page, a page to create an account, and a way back in when you forgot your password.

## What was built

| Page | Address | What it does |
|---|---|---|
| Sign in | `/sign-in` | Google, or email and password |
| Create account | `/sign-up` | The same two ways. With email you first have to open a link we send you |
| Forgot password | `/forgot-password` | Sends a link. Also gives a password to people who joined with Google |
| The page behind our links | `/auth/confirm` | Asks for one click before it uses the link |
| New password | `/new-password` | Only opens after such a link, and only for an hour |

| Other pieces | File |
|---|---|
| What the server does | `app/auth/actions.ts` |
| Rules and messages | `lib/accounts.ts`, `lib/validation.ts` |
| Who may see which page | `proxy.ts` |
| The texts of our two emails | `supabase/email-templates/` |

The home page now has **Sign in** and **Create a free account**. Whoever opens a private page without being signed in lands on the sign-in page.

No new packages, no migration, nothing new in Vercel's environment variables. One new secret: the Gmail app password. It lives **only** in Supabase.

> In Phase 10 we switched email sign-up off, because it was an open door that no page of ours used. Now it's a door we built, with a lock: nobody gets in without
> opening an email, and Supabase sends only a few emails per hour.

---

## Setup (your steps)

Until you do this, the email form answers "Accounts with email and password aren't available right now. Please use Google." Google keeps working all the time.

### Step A: A Gmail account that sends our emails (about 5 minutes, free)
Supabase's own test sender only writes to **your own team**, at most 2 emails an hour. For everyone else we need a sender. Gmail is free: up to 500 emails a day.

1. Make a **new** Gmail account just for ForgeSpace, for example `forgespace.app@gmail.com`. Everybody who gets our emails sees this address, so don't take your private one.
2. In that account: [myaccount.google.com/security](https://myaccount.google.com/security) → switch on **2-Step Verification**.
3. Open [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) → name it `Supabase` → **Create**. You get 16 letters.
4. Leave this page open for Step B. **Never put these letters in a chat, a screenshot or GitHub.** Not in our chat either.

### Step B: Supabase, project `forgespace-dev`
Do it in this order. Supabase only lets you change the email texts after number 1.

1. **Authentication → Emails → SMTP Settings** → switch on **custom SMTP**:

   | Field | Value |
   |---|---|
   | Sender email | the new Gmail address |
   | Sender name | `ForgeSpace` |
   | Host | `smtp.gmail.com` |
   | Port | `465` |
   | Username | the new Gmail address |
   | Password | the 16 letters, without spaces |

2. **Authentication → Rate Limits** → emails per hour: **20**. That's 480 a day, so Gmail's 500 are never reached.
3. **Authentication → Emails → Templates**:
   - **Confirm sign up**: subject `Confirm your email address`, and as the text everything from `supabase/email-templates/confirm-sign-up.html`.
   - **Reset password**: subject `Choose a new password`, and everything from `supabase/email-templates/reset-password.html`.
4. **Authentication → Sign In / Providers → Email** → switch it **on**, and check:
   - **Confirm email**: must be **on**. Without it, anyone could make an account with your address.
   - **Minimum password length**: `10`.
5. **Authentication → URL Configuration → Site URL**: `http://localhost:3000`, without a `/` at the end. The links in the emails start with it.

### Step C: Try it on your computer
Open http://localhost:3000/sign-up with an address that has **no** account yet:
1. Create an account, open the email, press **Yes, that was me**.
2. Sign out (round button at the top right), and sign in with your password.
3. Sign out, press **Forgot your password?**, and choose a new one.

### Step D: The same for `forgespace-prod`
Step B again. Check the project name at the top! Only the Site URL is different: `https://forgespaceai.vercel.app`.

### Step E: A lock against guessing (free)
Vercel → forgespace → **Firewall → Configure → New Rule**:

| Field | Value |
|---|---|
| Name | `Sign-in tries` |
| If | **Request Path** → **Is any of** → `/sign-in`, `/sign-up`, `/forgot-password`, `/new-password`, `/auth/confirm` |
| And | **Method** → **Equals** → `POST` |
| Then | **Rate Limit**, Fixed Window, **60** seconds, **10** requests, key **IP**, answer **Too Many Requests (429)** |

**Save Rule → Review Changes → Publish.** The free plan includes one rule like this and one million requests.

Why: to Supabase, all our visitors look like one visitor, because our server asks for them. So its own limit can't tell a robot from a normal person. Vercel can.

---

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| "Accounts with email and password aren't available right now" | Email is still off, or no SMTP is set and the address isn't in your team | Step B |
| "Something went wrong on our side" after **Create account** | Supabase couldn't send the email | Supabase → **Logs → Auth**. `Username and Password not accepted`: wrong app password, or typed with spaces |
| Supabase doesn't let you edit the email texts | No custom SMTP yet | Step B, number 1 first |
| The link in a live email opens `localhost` | Wrong **Site URL** in prod | Step D |
| No email | Spam folder, or this address already has an account | Try **Forgot your password?** |
| "We can't send more emails right now" | 20 in this hour are used up | Wait, or look at **Authentication → Users**: is somebody making many accounts? |

## Checklist

- [x] `npm run lint`, `npm test` (160 tests), `npm run test:browser` (14 tests) and `npm run build` pass
- [x] Every page and message looked at in light, dark, on a phone and on a very small screen
- [x] Signing in works without JavaScript, and with a link opened on another device
- [x] Dev database as it is now (email off): the form explains it instead of breaking
- [ ] Owner: Steps A to C, a real email arrives and its link works
- [ ] Owner: Step D
- [x] Live after the push. Google works, and the email form waits for Step D
- [ ] Owner: Step E

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | How passwords are stored, what a one-time link is, forms that work without JavaScript |
| [code-walkthrough.md](code-walkthrough.md) | Every new file, piece by piece |
| [design.md](design.md) | The ways into your account as diagrams, and what protects them |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
