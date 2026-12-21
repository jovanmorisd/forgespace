# Phase 2: Learn

## 1. Authentication vs. authorization

- **Authentication** = *who are you?* (Phase 2: Google proves it.)
- **Authorization** = *what are you allowed to do?* (Phase 3: you can only see your own projects.)

They're easy to mix up. Keep them as separate questions in your head.

---

## 2. OAuth: "Sign in with Google" in plain words

Imagine a hotel. You don't show the hotel your house keys. You show the front desk your passport,
and they give you a **room key card** that works only for your room.

| In the story | In ForgeSpace |
|---|---|
| You | The user |
| Passport office | Google: checks who you are |
| Front desk | Supabase Auth: trusts Google, gives you a session |
| Room key card | The **session** (stored in cookies) |
| Hotel | ForgeSpace |

ForgeSpace **never sees your Google password.** Google only tells Supabase "this is really person X with this email".

### The **one-time code** and PKCE
After you approve at Google, you're sent back to ForgeSpace with a short-lived **code** in the address bar.
Our server trades that code for a real session. **PKCE** (say "pixie") is an extra lock: before leaving, our
server stored a secret in a cookie. Only the browser holding that cookie can complete the trade, so a stolen
code is useless on its own.

---

## 3. Cookies and sessions

A **cookie** is a small piece of text a website asks your browser to keep, and the browser sends it back on every
request to that site. That's how the server remembers "this request is from the person who signed in".

- The session is made of **tokens**: long random-looking strings signed by Supabase.
- They **expire** quickly for safety. `proxy.ts` quietly **refreshes** them before each dashboard visit.
- `getClaims()` **checks the token's signature**, so a token someone forged or edited is rejected.

> **Rule:** on the server, never trust data just because it sits in a cookie. Verify it (`getClaims()`).

---

## 4. Environment variables: settings that live outside the code

```
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
```
- On your PC they're in `.env.local`. On Vercel they're in Settings → Environment Variables.
- Code reads them with `process.env.NEXT_PUBLIC_SUPABASE_URL`.
- **`NEXT_PUBLIC_` = sent to the browser.** Use that prefix only for values that are safe to be public.
  Our publishable key is safe, because Row-Level Security (Phase 3) protects the data.
  **Secret** values (the encryption key in Phase 4) will **never** get that prefix.
- Same code, different settings: your PC talks to `forgespace-dev`, the live site to `forgespace-prod`.

---

## 5. JavaScript: `async` / `await` and Promises

Talking to Google or a database takes time. JavaScript doesn't freeze while it waits. Instead, the slow
operation returns a **Promise**: "I'll have the answer later".

```js
async function loadUser() {
  const supabase = await createClient();        // wait for the client
  const { data } = await supabase.auth.getClaims();  // wait for the check
  return data;
}
```
- `async` marks a function that waits on things. It always returns a Promise.
- `await` means "pause **this function** until the answer arrives". The rest of the app keeps running.

### Destructuring: unpacking values
```js
const result = { data: { claims: {...} }, error: null };
const { data, error } = result;   // same as: const data = result.data; const error = result.error;
```

### Optional chaining `?.` and fallback `??`
```js
data?.claims                      // if data is null/undefined → undefined (no crash)
name ?? claims.email              // if name is null/undefined → use the email instead
```

---

## 6. Forms and Server Actions

```tsx
<form action={signInWithGoogle}>
  <button type="submit">Sign in with Google</button>
</form>
```
`signInWithGoogle` lives in a file starting with `"use server"`. That makes it a **Server Action**: a function
that runs **on the server** when the form is submitted. There's no API to write and no JavaScript needed in the
browser, and the button even works before the page finishes loading.

> Server Actions are public endpoints under the hood. Anyone can call them, so they must check who's
> calling when it matters (Phase 3+).

## 7. Route Handlers

`app/auth/callback/route.ts` exports a `GET` function. It's not a page: it handles a request and returns a
response (here, a redirect). Google's redirect lands here.

## 8. The proxy (Next.js 16's name for "middleware")

`proxy.ts` runs **before** matching requests reach a page, like a bouncer at the door:
- refresh the session cookies
- no valid session? → redirect to `/`

`matcher: ["/dashboard/:path*"]` means it only runs for dashboard pages. Every proxy run is a function call on
Vercel, so skipping public pages keeps us well inside the free plan.

## 9. Streaming with `<Suspense>`

Reading cookies happens **per request**, so that part can't be pre-built. The dashboard sends its frame
(header, theme button) instantly, shows "Loading your account…", and **streams** in the personal part a moment
later. `<Suspense fallback={...}>` marks that boundary.
