# Phase 4: Learn

## 1. Why an API key needs more care than a project name

An API key works like a prepaid card without a PIN: whoever has it can spend the owner's money. So we follow
three rules everywhere:
1. **Store it scrambled**, so a stolen database is useless.
2. **Unscramble it only on the server**, only for the moment it's needed.
3. **Never write it down anywhere else**: not in logs, error messages, web addresses or the page.

## 2. Encryption in plain words

**Encryption** scrambles text so that only someone with the right secret can read it again.

| In the story | In ForgeSpace |
|---|---|
| A safe | The encrypted text in the database (`encrypted_key`) |
| The safe's key | `KEY_ENCRYPTION_SECRET`, kept in Vercel's settings |
| What's inside | The user's API key |

The safe and its key are kept **in two different places** (Supabase and Vercel). A thief needs both.

**Encryption is not hashing.** A *hash* is a one-way scramble: you can never get the original back. That's right for
passwords, where you only compare. We need the original API key back to call the provider, so we encrypt.

### AES-256-GCM, piece by piece
- **AES** is the scrambling method that banks and governments use. **256** is the size of the secret, in bits (32 bytes).
- **GCM** adds a **tag**, like a seal on an envelope. If anyone changes even one letter, the seal breaks and
  unlocking fails. Without it, you'd get garbage and not notice.
- The **IV** is a fresh random number for every encryption. It makes the same key look different each time. It isn't
  secret, but it must **never** be used twice.

### The clever part: the label on the envelope
Imagine a thief copies the database. They can't read anything. But they could sign up at ForgeSpace, put *your*
scrambled key into *their* own row with *their* server's address, and press "Test". Our server would politely
unscramble your key and send it to them!

So we glue a **label** to every encrypted key: its workspace, provider and address. The label isn't secret, but the key
only unlocks if the label still matches. Copy it somewhere else, and it's dead. (The official name is "additional
authenticated data", AAD.)

## 3. Bytes and base64

Computers store everything as **bytes** (numbers from 0 to 255). Scrambled text contains bytes that aren't letters,
so you can't just print it. **Base64** writes any bytes using only letters, digits, `+`, `/` and `=`.
```js
Buffer.from("Hi").toString("base64");          // "SGk="
Buffer.from("SGk=", "base64").toString();      // "Hi"
```
⚠️ Base64 is **not** encryption. Anyone can turn it back.

## 4. HTTP status codes: how servers say "how it went"

| Code | Meaning | What we tell the user |
|---|---|---|
| 200 | OK | "accepted this key" |
| 301, 302… | "Go somewhere else" (redirect) | We never follow it. "Check the address" |
| 400, 401, 403 | Bad request / who are you? / not allowed | "didn't accept this key" |
| 404 | Not found | "No OpenAI-compatible API answered there" |
| 429 | Too many requests | "Wait a minute" |
| 500 and up | The server itself is broken | "having problems right now" |

**Look before you trust.** We tried fake keys on the real providers before writing any code:
- Gemini answers a wrong key with **400**, everyone else with 401.
- OpenRouter answers **200 OK to a fake key**, because its list of models is public. A simple "200 means it works" test
  would have told users a broken key was fine. So we ask a second time *without* a key: if that works too, the key was never
  really checked, and we say so.
- `https://openrouter.ai/models` also says 200, but it's a web page. So we check that the answer is JSON.

> A green check mark is a promise. Only show it when you know it's true.

## 5. SSRF: tricking our server into being the burglar

**SSRF** = Server-Side Request Forgery. Users can type any server address, and **our** server then calls it.
Our server stands *inside* Vercel's network, where things might be reachable that outsiders can't reach.

*Think of a receptionist who will phone any number you give them. Ask them to dial an internal extension, and
you've reached someone you could never call yourself.*

So the live site refuses **private addresses**:

| Address | What it is |
|---|---|
| `127.0.0.1`, `localhost`, `::1` | "this computer" |
| `10.…`, `172.16–31.…`, `192.168.…` | home and office networks |
| `169.254.169.254` | in many clouds: a service that hands out secrets |

Attackers know ways around simple checks, so the guard handles these too:

| Trick | Our answer |
|---|---|
| Writing 127.0.0.1 as `2130706433` or `0x7f.1` | The URL parser turns them back into 127.0.0.1 first |
| A normal-looking name that points at 127.0.0.1 (`localtest.me` really does) | We check the **address behind the name** |
| A name that changes its address after the check ("DNS rebinding") | We check **at the moment of connecting**, not before |
| A public server that redirects to a private one | We never follow redirects |
| Hiding an IPv4 address inside an IPv6 one | We unwrap it and check the real one |

**DNS** is the internet's phone book: it turns names (`api.groq.com`) into addresses (`104.18.38.236`).

## 6. JavaScript: turning old-style callbacks into Promises

Older Node.js functions don't return a Promise. You hand them a function to call later (a **callback**).
You can wrap them so that `await` works:
```js
const answer = await new Promise((resolve, reject) => {
  https.request(url, options)
    .on("response", resolve)   // it worked → the await gives you the answer
    .on("error", reject)       // it failed → the await throws the error
    .end();
});
```

### Your own error types
```js
class BlockedAddressError extends Error { message = "Use a public address…"; }

try { … } catch (error) {
  if (error instanceof BlockedAddressError) return failed(error.message);  // our own text: safe to show
  return failed("Couldn't reach the server.");                             // someone else's text: don't show it
}
```
`instanceof` asks "is this error one of ours?". We never show or log unknown errors here, because some of them repeat the
whole request, **including the key**.

### Regular expressions: patterns for text
`/^[!-~]+$/` means: from start (`^`) to end (`$`), one or more (`+`) characters between `!` and `~`. Those are all
the visible keyboard characters. No spaces, no line breaks, no emoji.

## 7. React: custom hooks

A **hook** is a function whose name starts with `use` and that can remember things for a component. You can build your own
out of smaller ones:
```tsx
const { result, pending, formProps } = useFormAction(addKey);
```
Inside, `useFormAction` combines `useState` (remember the result) and `useTransition` (know when we're waiting). Two
forms use it, and the tricky part is written once.

**Why we needed it:** React empties a `<form action={…}>` after every submit, *even when the server reports a problem*. In
our first version, a failed custom server made the form jump back to "Google Gemini". Pasting the key again would have
sent it to **the wrong company**. We only saw that by trying it in a real browser.

## 8. Tests you can trust

- **Fake what you don't control.** `vi.mock` replaces the network with prepared answers, so tests are fast and also cover
  "what if the provider is down?".
- **Test the attack, not just the happy path.** The test server counts connections. "Blocked" must mean **zero** connections.
- **Test the test.** We opened 7 security holes in the database on purpose. The isolation test caught all 7. A test that
  can't fail tells you nothing.

**The bug the tests caught:** mixing IPv4 and IPv6 ranges in one list made Node block **every** normal address. On your
computer you'd never notice, because localhost mode skips the guard. The live site would have refused Groq,
OpenRouter and everyone else. "Works on my machine", the sequel.
