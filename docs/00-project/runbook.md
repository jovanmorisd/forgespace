# Runbook: what to do when…

A runbook is a list you write while everything is calm, for the day when it isn't. Find your problem, follow the steps.

**First, always:** nothing here can cost you money. Without a credit card, the worst case is that the site stops for a while.

| What you notice | Go to |
|---|---|
| Nobody can sign in, every page says "Couldn't load…" | [1. The database is asleep](#1-the-database-is-asleep) |
| The site broke right after a push | [2. Go back to the last good version](#2-go-back-to-the-last-good-version) |
| Someone abuses the site, or a free limit is almost used up | [3. Someone uses far too much](#3-someone-uses-far-too-much) |
| Emails don't arrive, or robots make accounts | [8. Trouble with emails or accounts](#8-trouble-with-emails-or-accounts) |
| A flood of visits that aren't real people | [4. The site is under attack](#4-the-site-is-under-attack) |
| A secret was pasted in the wrong place | [5. A secret leaked](#5-a-secret-leaked) |
| Something is really wrong and you need time to think | [6. Emergency stop](#6-emergency-stop) |
| GitHub sends an e-mail about a "Dependabot alert" | [7. A package has a security hole](#7-a-package-has-a-security-hole) |

## Where to look

| Question | Where |
|---|---|
| Is it broken for everyone? | Open https://forgespaceai.vercel.app in a private window |
| What went wrong on the server? | Vercel → forgespace → **Logs**. Our lines start with `[db]`. The free plan keeps **1 hour** of logs, so look quickly |
| Does the keep-awake check work? | Vercel → forgespace → **Observability → Schedules** → `keep-awake` |
| How much of the free plan is used? | Vercel → **Usage**, and Supabase → **Usage** |
| Is it Vercel's or Supabase's fault? | https://www.vercel-status.com and https://status.supabase.com |

## 1. The database is asleep

Supabase pauses free projects that hardly get used for a week. ForgeSpace asks its database for the time every four hours, which normally keeps it
awake, but Supabase doesn't promise that. You get an e-mail about a week before a pause.

1. https://supabase.com/dashboard → **forgespace-prod** → **Resume project**. It takes a few minutes. Nothing is lost.
2. Check `keep-awake` in Vercel. If its runs failed, ask Claude Code to look at it.

A paused project can be resumed for **one year**. `forgespace-dev` isn't kept awake: it's normal that it sleeps when you don't build. Resume it when you need it.

## 2. Go back to the last good version

1. Vercel → forgespace → on the overview page, in the box **Production Deployment**: **Instant Rollback → Continue**. The old version is back in seconds.
   The free plan can go back **one** version.
2. Find and fix the mistake calmly on your computer, then push.
3. After a rollback, Vercel doesn't put new pushes online by itself anymore. Use **Undo Rollback** when your fix is ready.

The database does **not** go back. Our migrations only add things, so an older version of the website still works with it.

## 3. Someone uses far too much

Run this in the **forgespace-prod** SQL Editor. It shows who used the most today:

```sql
select u.email, r.in_day as requests, private.saved_bytes(m.workspace_id) / 1000000.0 as megabytes
from private.ai_requests r
join auth.users u on u.id = r.user_id
join public.workspace_members m on m.user_id = r.user_id
where r.day = (now() at time zone 'utc')::date
order by r.in_day desc
limit 20;
```

300 requests is the daily limit, so one person at 300 is allowed. Many new accounts at 300 are not normal.

- **Remove an account:** Supabase → **Authentication → Users** → the user → **Delete user**. This deletes all of their data too, and it can't be undone. Someone
  who is signed in right now can go on for up to an hour, until their login runs out.
- **Stop new accounts for now:** **Authentication → Sign In / Providers** → switch off **Allow new users to sign up** → **Save**. People who already have an
  account can still sign in.

## 4. The site is under attack

Vercel blocks most floods by itself. If it doesn't: Vercel → forgespace → **Firewall** → switch on **Attack Mode**. Visitors then see a short check before the site opens.
It's free, and blocked visits don't count. Switch it off again when it's over.

## 5. A secret leaked

A secret that was on GitHub, in a chat or in a screenshot counts as leaked, even if you deleted it a minute later. Replace it first, clean up later.

| Secret | What to do |
|---|---|
| **Google Client Secret** | Google Cloud → **Clients → ForgeSpace web** → add a new secret → paste it into Supabase (dev **and** prod) → test signing in → delete the old secret |
| **`KEY_ENCRYPTION_SECRET`** (live) | See below: this one locks everyone's AI keys |
| **Gmail app password** | [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) → delete it, make a new one → paste it into Supabase (dev **and** prod) → **Emails → SMTP Settings** |
| **Supabase secret key or database password** | We don't use them. Make new ones in Supabase → **Project Settings** |
| **Your own AI key** | Delete it on the provider's website, then connect a new one in ForgeSpace |
| **Publishable key, project URL** | Not secret. Nothing to do |

If the **live `KEY_ENCRYPTION_SECRET`** leaked, someone also needs a copy of the database to open the keys. Don't bet on that:

1. Make a new secret (the command is in `.env.example`), and replace it in Vercel → **Settings → Environment Variables**. Then **Redeploy**.
2. The saved keys can't be opened with the new secret. Remove them in the prod SQL Editor: `delete from public.api_keys;`
3. Tell your users on the home page to delete their old key at the provider and connect a new one. That's embarrassing and right.

## 6. Emergency stop

Supabase → **forgespace-prod** → **Project Settings → General → Pause project**. Nobody can sign in, read or write anything, and all data stays. **Resume project** undoes it.

## 7. A package has a security hole

Open the alert on GitHub, then ask Claude Code: *"Dependabot reports a problem with package X. Does it affect ForgeSpace? Update it with the smallest change and run all
tests."* Not every alert matters: a hole in a tool that only runs on your computer is less urgent than one in the live site.

## 8. Trouble with emails or accounts

- **No email arrives for anyone:** Supabase → **forgespace-prod** → **Logs → Auth**. "Username and Password not accepted" means that the app password is gone. That happens
  by itself when you change the password of the Gmail account. Make a new one, as in section 5.
- **"We can't send more emails right now":** the 20 of this hour are used up. Look at **Authentication → Users**. A few new people: wait. Many strange addresses: robots.
- **Robots make accounts:** **Authentication → Sign In / Providers → Email** → switch it **off**. People with a password can't sign in until you switch it on again, but nothing
  is lost, and Google keeps working. Then ask Claude Code to add **Turnstile**, the free check against robots.

## Once a month (5 minutes)

- [ ] Open the live site, sign in, ask one question
- [ ] Vercel → Observability → Schedules: did `keep-awake` run?
- [ ] Vercel and Supabase → Usage: is anything above half?
- [ ] GitHub → **Issues** and **Security**: anything new?
