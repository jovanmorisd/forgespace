# Phase 10: The Claude Code Prompt

```text
Build Phase 10 of ForgeSpace: a safety review, automatic browser tests, and the launch.
Read CLAUDE.md, docs/00-project/ and every shortcut: comment first.

REVIEW BEFORE FIXING
- Look at the app like an attacker. Where does something from outside come in? What's worth stealing? What can be used up?
- Look at the SETTINGS of Supabase, Vercel and GitHub too, not only at our code. Defaults count.
- Check each suspicion against facts before you call it a finding. Say what you looked at and found fine.
- Tell me which findings need MY click in a dashboard.

FIX
- Security headers that don't break sign-in, PDF reading or streaming. Read the Next.js guide on CSP for this version.
- The smallest change per finding. Ask me before adding anything that isn't a fix.

BROWSER TESTS
- Playwright, on the PRODUCTION build, with the browser I already have.
- Pretend Supabase and AI. The database behind it must be a real Postgres with our real migrations, so RLS counts.
- No setting in the app that switches a protection off for tests.
- Cover: sign-in without JavaScript, idea to board, PDF to cited answer, a stranger opening my project, deleting the account.
- Every test also fails when the browser had to block something.

PROVE IT
- Break protections on purpose: each must turn a test red.
- Test limits with many requests at the SAME moment, on a real Postgres.
- Run the attacks from all earlier phases again, development and production.

LAUNCH
- A runbook for a beginner: asleep database, broken push, abuse, attack, leaked secret, emergency stop. Try every command in it.
- A launch checklist, and a short text to share the link.

DO NOT add paid services, analytics, or a second monitoring tool.
```

## Why this prompt works

- **"Review before fixing"**: whoever starts with fixing finds only what they already suspected.
- **"Settings, not only our code. Defaults count."** This sentence found the open sign-up with e-mail and password.
- **"Check each suspicion against facts"**: AI models like to list twenty scary things. Half of them don't apply.
- **"No setting that switches a protection off for tests"**: such settings are a classic. One day they're on in the real site.
- **"With many requests at the SAME moment"**: without this, the limits would have looked perfect.
- **"Try every command in it"**: a runbook with a typo is worse than none, because you find out on the worst day.
