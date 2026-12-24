# Phase 12: Learn

## 1. How to check a password without knowing it

Never save a password. If the database is ever stolen, the thief would have all of them, and most people use the same one everywhere.

Save a **hash** instead. A hash function is a meat grinder for text: easy in one direction, impossible backwards.

```
"three random words"  →  grinder  →  $2a$10$N9qo8uLOickgx2ZMRZoMye…
```
When you sign in, your password goes through the same grinder. Same result? Then it was the right one. Nobody ever has to read it.

Two more tricks, and Supabase does both:
- **Salt**: before grinding, it adds a random piece that's different for everyone. Two people with the same password get different hashes.
- **Slow on purpose**: this grinder (**bcrypt**) takes a fraction of a second. You don't notice. A thief who wants to try a billion passwords does.

**What makes a password good is its length.** `P@ss1!` is short and annoying. `three random words` is long and easy. So our only rule is: at least 10 characters.

## 2. The one-time link

How do we know that an address is really yours? We send something there that only its owner can see: a link with a long random **token**.

```
https://forgespaceai.vercel.app/auth/confirm?token_hash=pkce_9f2c…&type=email
                                             └── which token ──┘ └ what for ┘
```
The part after `?` is called **search params**: small notes for the page, separated by `&`.

A token must be impossible to guess, work **once**, and get old. Ours lives for one hour.

**Why does our page ask for a click?** Many mail programs open every link by themselves, to look for viruses. If opening were enough, the program would use up your link before you do. There's a
second reason: somebody could sign up with *your* address and *their* password. One careless tap on the link, and you'd have an account that a stranger can open. The page asks: "Is this your
account?"

## 3. Don't answer questions nobody should ask

Type a stranger's address into a sign-in form. If the page says "wrong password", you learn: this person has an account here. For a site about illnesses that would be terrible, and for thieves it's a
list of good targets. So we always say the same:

| Page | Address has an account | It doesn't |
|---|---|---|
| Sign in | Wrong email or password | Wrong email or password |
| Forgot password | If … has an account here, an email is on its way | exactly the same |
| Create account | We've sent an email to … | exactly the same |

The last one isn't quite true if you already have an account. That's why there's a hint below it: "If you already have an account, we don't send this email."

## 4. A form that works before JavaScript does

On a slow phone you see our page before its JavaScript has arrived. With `useActionState` the form works anyway, because React writes a normal HTML form that any browser can send:

```tsx
const [result, submit, pending] = useActionState(signInWithPassword, undefined);
return <form action={submit}>…</form>;
```
You get three things back (**destructuring** an array: names in the same order):
- `result`: what the server answered last time. `undefined` at first.
- `submit`: what the form should do when it's sent.
- `pending`: `true` while we wait.

After every try React empties the form. That's good for the password and annoying for the email. So the server sends the email back, and it becomes the new starting value:
`defaultValue={result?.email}`. The `?.` means: "only if there is a `result`, otherwise `undefined`".

## 5. JavaScript you meet here

**`switch`**: like many `if`s about the same value.
```ts
switch (code) {
  case "email_provider_disabled":
  case "signup_disabled":          // two cases, one answer
    return "… Please use Google.";
  default:                         // everything we didn't think of
    return "Something went wrong on our side.";
}
```

**Functions as children**: normally you put elements between tags. You can also put a function there, and the parent calls it with something it knows:
```tsx
<AccountForm …>
  {(email) => <EmailField typed={email} />}
</AccountForm>
```

**`some`**: "is there at least one in the list that …?" It stops at the first yes.
```ts
amr.some(({ method }) => method === "otp")
```

**Regular expressions**: a pattern for text. `/^[\w-]{20,200}$/` means: from start (`^`) to end (`$`) only letters, digits, `_` and `-`, between 20 and 200 of them.

**Folders in brackets**: `app/(account)/sign-in/page.tsx` has the address `/sign-in`. Next.js leaves out names in round brackets. They're only there to group pages that share a frame.

## 6. Who sends the emails?

Email is older than the web, and its language is called **SMTP**. Supabase speaks it with Gmail's computer: "Hello, I'm this account, here's my password, please deliver this." We give it an
**app password**: a password for one program only. If it leaks, you delete it, and your Gmail account stays safe.
