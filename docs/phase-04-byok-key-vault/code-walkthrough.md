# Phase 4: Code Walkthrough

## New and changed files

```
ForgeSpace/
├── supabase/
│   ├── migrations/20261223000000_api_keys.sql  ← NEW: the api_keys table
│   └── tests/rls_isolation.sql                 ← CHANGED: also attacks api_keys
├── lib/
│   ├── crypto.ts            ← NEW: encrypt, decrypt
│   ├── guarded-fetch.ts     ← NEW: the SSRF guard
│   ├── test-key.ts          ← NEW: does this key work?
│   ├── providers.ts         ← NEW: the four providers
│   ├── use-form-action.ts   ← NEW: form helper that keeps your text
│   ├── action-result.ts     ← NEW: { ok, message }, what every action reports
│   ├── validation.ts        ← CHANGED: rules for keys and addresses
│   ├── supabase/server.ts   ← CHANGED: requireUser(), getWorkspaceId()
│   └── *.test.ts            ← NEW: crypto, guarded-fetch, test-key (77 tests in total now)
├── components/
│   ├── form-styles.ts       ← NEW: shared Tailwind classes
│   └── result-message.tsx   ← NEW: green or red message
├── app/dashboard/
│   ├── layout.tsx           ← NEW: header + menu for all signed-in pages
│   ├── keys/                ← NEW: page.tsx, actions.ts, forms.tsx
│   └── page.tsx, actions.ts, forms.tsx  ← CHANGED: use the shared pieces
├── proxy.ts                 ← CHANGED: lets form submissions through to their own login check
├── vitest.config.mts        ← NEW: test settings
└── .env.example             ← CHANGED: KEY_ENCRYPTION_SECRET
```

---

## `lib/crypto.ts`

```ts
const iv = randomBytes(IV_BYTES);
const cipher = createCipheriv("aes-256-gcm", masterKey(), iv).setAAD(Buffer.from(JSON.stringify(context)));
const scrambled = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
return Buffer.concat([iv, cipher.getAuthTag(), scrambled]).toString("base64");
```
1. A fresh random IV.
2. A "cipher" (scrambling machine) with our secret, the IV, and the **label** (`setAAD`).
3. Scramble the text. `update` handles the text, `final` finishes the last piece.
4. Glue together IV (12 bytes) + tag (16 bytes) + scrambled text, and write it as base64.

`decrypt` does the same steps backwards. `decipher.final()` **throws** if the tag, the label or the secret doesn't fit.
There's no "maybe": you get the exact original or an error.

```ts
if (key.length !== 32) throw new Error("KEY_ENCRYPTION_SECRET must be 32 random bytes…");
```
A missing or weak secret (like `password123`) stops everything immediately. Failing loudly beats storing badly locked keys.

---

## `lib/guarded-fetch.ts`

**`isPublicAddress(address)`** compares an address with IANA's official lists of special ranges, using Node's `BlockList`.
`"10.0.0.0/8"` means "every address whose first 8 bits match", so everything starting with `10.`.
Anything that isn't an address at all counts as **not** public. When unsure, refuse.

**`isAllowed(url)`** checks what's visible in the URL: `https`, and no private IP written directly in it.

**`publicLookup`** is called by Node at the moment it connects, to turn a name into an address. Ours asks DNS, then
refuses if **any** answer is private. Checking and connecting use the *same* answer, so there's no gap to exploit.

**`guardedFetch`** works like the normal `fetch`, so Phase 5 can hand it straight to the AI SDK:
- checks `isAllowed`,
- sends the request with `lookup: publicLookup`,
- returns redirects as they are and never follows them,
- turns Node's old-style answer into a modern `Response`.

`inDevelopment()` switches the address checks off on your own computer, so FreeLLMAPI on `localhost` works there.
`npm run build` fixes this to "off" for the live site.

---

## `lib/test-key.ts`

`keyHeaders` knows which header each provider wants. `ask` sends the request, reads only the **status** and
content type, then hangs up (`body.cancel()`): we never download what a stranger's server sends.

```ts
if (baseUrl && (await ask(`${api}/models`)).listedModels) { … "doesn't prove the key itself is right" }
```
The second question, without a key. If that works too, the server never checked the key.

---

## `lib/use-form-action.ts`

```ts
event.preventDefault();                       // stop React from emptying the form
startTransition(async () => {
  const result = await action(new FormData(form));
  startTransition(() => setResult(result));
  if (result.ok) form.reset();                // empty it only when it worked
});
```
`method: "post"` in `formProps` matters if someone submits before JavaScript has loaded. The browser's default is GET, which
puts every field **into the web address**, and so into the browser history and logs.

---

## `app/dashboard/keys/actions.ts`

**`addKey`**: check input → who's signed in → **test** → encrypt → save. Nothing is saved unless the key passed.
```ts
last_four: key.length < 12 ? "" : key.slice(-4),
```
Showing 4 characters of a 50-character key is harmless. For a key like `ollama`, it would give most of it away.

**`testSavedKey`**: loads the row (RLS: only your own), decrypts it with the row's label, and tests it. If the row was
tampered with, `decrypt` throws and the key is never sent anywhere.

**`console.error("[keys] can't encrypt:", …)`**: this message is *ours* and contains no user data, so it's safe to log.

---

## `app/dashboard/keys/page.tsx`

```ts
.select("id, provider, base_url, last_four, created_at")
```
`encrypted_key` is left out on purpose. The page doesn't need it, so it never leaves the database.

`<Suspense>` wraps only the list. The title, the form and the help text are pre-built and show instantly.

---

## `app/dashboard/layout.tsx`

A **layout** wraps every page in its folder. The header used to be copied into the page; now it's written once.
It does **not** check the login. Next.js doesn't run a layout again when you move between its pages, so each page and
action checks for itself.

## `lib/supabase/server.ts`: `requireUser()`

The login check used to be written in two places. Now pages and actions share one:
```ts
await io();
```
Supabase reads the clock to see whether your login has expired. Next.js tries to prepare pages ahead of time, and a
page prepared earlier would use an old time. `io()` says "from here on, wait for the real visit".

## `proxy.ts`

It still sends signed-out visitors home when they **open** a page. Form submissions (`POST`) now pass through, because every
action calls `requireUser()` anyway and answers in the way the waiting form understands.

## `supabase/tests/rls_isolation.sql`

New attacks: Bob reads, deletes and plants keys in Alice's workspace. Even Alice can't **update** a saved key. Deleting
Bob's account removes his key and leaves Alice's alone.
