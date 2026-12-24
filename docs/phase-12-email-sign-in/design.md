# Phase 12: Design

## Creating an account

```mermaid
sequenceDiagram
    participant Y as You
    participant F as ForgeSpace
    participant S as Supabase
    participant M as Your mailbox
    Y->>F: email and password
    F->>S: sign up
    S->>S: save the account, "not confirmed"
    S->>M: email with a one-time link (through Gmail)
    F-->>Y: "We've sent an email"
    Y->>F: opens the link, on any device
    F-->>Y: "Is this your account?"
    Y->>F: "Yes, that was me"
    F->>S: here's the token
    S-->>F: login session
    F-->>Y: your projects
```
If the email can't be sent, Supabase doesn't keep the account either. So the limit for emails is also a limit for new accounts.

## Forgot password

```mermaid
flowchart TD
    A["/forgot-password"] --> B{Does the address<br/>have an account?}
    B -- yes --> C[Email with a link]
    B -- no --> D[Nothing is sent]
    C --> E["Same answer on the page"]
    D --> E
    C --> F["/auth/confirm: press Continue"]
    F --> G["/new-password"]
    G --> H[New password saved,<br/>all other devices signed out]
    I[Signed in, but without a link] -- tries /new-password --> A
```

## What protects what

| Someone tries to … | What stops them |
|---|---|
| guess a password | At least 10 characters, bcrypt, and 10 tries a minute per visitor (Step E in the README) |
| find out who has an account | The same answers for known and unknown addresses |
| make thousands of accounts | Each needs an email, and only 20 are sent per hour. Without an email no account is kept |
| make an account with your address | You have to open the link **and** press the button |
| take over your account at your unlocked computer | A new password needs a fresh link from your mailbox |
| use an old link | It works once, for an hour |
| keep using a stolen login | A new password signs out all other devices |
| read passwords in our logs or database | Logs only get error codes. Supabase stores only hashes |

## What stays open, on purpose

- **A robot could use up our 20 emails.** Then nobody can create an account with email for an hour. Google still works. If it happens, we add **Turnstile**, a free check against robots by
  Cloudflare. We don't have it yet, because it needs code from another company on our page.
- **Very careful measuring** can still show whether an address has an account: sending an email takes a moment longer. Hiding that would cost more than it's worth here.
- **Leaked passwords:** Supabase can refuse passwords that are on known lists, but only in the paid plan.

## Google and password together

Same address, same account. If you joined with Google, **Forgot your password?** gives you a password as well. If you joined with a password, the Google button opens the same account.
