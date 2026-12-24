# Phase 12: The Claude Code Prompt

```text
Add a sign-in page to ForgeSpace: Google, or email and password. Also: create an account, and forgot password.
Read CLAUDE.md, docs/00-project/, docs/phase-10-launch/README.md (why email sign-up is off) and app/auth/ first.
Check Supabase's CURRENT docs for limits, email sending and plans. Don't trust your memory.

BUILD
- Pages /sign-in, /sign-up, /forgot-password, /new-password, and one page behind the links in our emails.
- Same style as the rest, light and dark. No moving 3D here.
- Supabase does the passwords. We never store, log or return one.
- Links must work on another device than the one where you started, and only after a click on our page.
- The forms must work before our JavaScript has loaded, and keep the typed email after a mistake.

SAFE
- The same answer whether an address has an account or not: signing in, signing up, forgot password.
- A new password only with a fresh link from an email. Being signed in isn't enough.
- Check everything again in the action, not only on the page.
- If email sign-in is switched off in Supabase, say so in a friendly way. Google must always keep working.

FREE
- No paid service, no credit card, no domain. Tell me who sends the emails and what the limits are.

PROVE IT
- Teach the pretend Supabase in e2e/ about passwords and give it a mailbox.
- Test: whole sign-up, wrong password, used link, forgot password, strangers, no JavaScript.
- Look at every page AND every message in light, dark and phone size, with a very long email address.

Write me exact setup steps for dev and prod. I type all secrets myself, and never into this chat. DO NOT push.
```

## Why this prompt works

- **"Read why email sign-up is off"**: the project had decided the opposite two days before. Whoever changes a decision should know its reason.
- **"Don't trust your memory"**: Supabase's own sender only writes to your team, and new free projects can't change the email texts without SMTP. Both would have shown up only after the launch.
- **"The same answer"**: nobody notices this mistake by trying the page. You have to ask for it.
- **"With a very long email address"**: this sentence found the one ugly bug. With a short address everything looked perfect.
- **"I type all secrets myself"**: an app password in a chat is a leaked app password.
