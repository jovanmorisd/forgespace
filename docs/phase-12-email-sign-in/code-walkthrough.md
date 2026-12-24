# Phase 12: Code Walkthrough

## 1. `lib/accounts.ts`: rules and words

- `explainAuthError(code)`: Supabase answers with short codes like `invalid_credentials`. This makes a sentence out of them that says what to do next. Codes we don't know get a general
  answer.
- `hasFreshEmailLink(amr)`: the login token contains a note called `amr`: how you signed in, and when. `otp` and `recovery` mean "with a link from an email". Only then, and only for an hour, you may
  choose a new password. Otherwise anyone who finds your computer unlocked could change it and take your account.

## 2. `lib/validation.ts`: what counts as an email and a password

- `emailAddress`: cuts off spaces, makes it lowercase, checks it.
- `newPassword`: at least 10 characters, at most 72 **bytes**. bcrypt can't use more. `TextEncoder` counts bytes, because an emoji is one character but four bytes.
- `signInInput` doesn't check the length. If we ask for 12 characters one day, people with 10 must still get in.

## 3. `app/auth/actions.ts`: what the server does

Each function checks what was typed, asks Supabase, and either sends you on (`redirect`) or returns a message.

- `signInWithPassword`: if the address isn't confirmed yet, it sends a new link by itself. That's safe: Supabase only says "not confirmed" when the password was right.
- `signUp`: the answer is the same for new and known addresses.
- `forgotPassword`: one error is only written to the log and not shown: "too many emails". Supabase only gives it for addresses that have an account, so it would tell on them.
- `openEmailLink`: the button on `/auth/confirm`. It trades the token for a login.
- `saveNewPassword`: checks `hasFreshEmailLink` **again**. The page did that too, but anyone can call an action without opening its page. Changing the password also signs out all other
  devices. Supabase does that.

`logAuthError` in `lib/log.ts` writes only the code. Supabase's own messages can contain the address.

## 4. `proxy.ts`: the doorman

It had one question: "Are you signed in?" Now there are two kinds of pages:

| | Private page | `/sign-in`, `/sign-up` |
|---|---|---|
| Signed in | come in | go to your projects |
| Signed out | go to the sign-in page | come in |

In code that's one line: `if (isSignedIn !== isSignInPage || …) return response;`. Go through the four boxes with it: only the two "come in" boxes are true.

`response.cookies.getAll().forEach(…)`: the doorman may have just renewed your login. If he sends you to another page, the new cookies have to come along, because the old ones stop working.

## 5. `app/(account)/`: the pages

- `layout.tsx`: the frame. The form on one side, the paper city on the other. On phones the city isn't shown, and the browser doesn't even load the picture. `min-w-0` lets the column get narrower than
  its longest word. Without it, a long email address made the page wider than the phone.
- `google-button.tsx`: `group-has-[[role=status]]:hidden` means: "Hide this as soon as there's a success message somewhere in the group."
- `forms.tsx`: one `AccountForm` for all five forms. It shows the fields, the error, the button, and after success a card instead of the form.
- `PasswordField`: **Show** changes the `type` from `password` to `text`. `autoComplete="new-password"` tells your browser to suggest a strong one.
- `auth/confirm/page.tsx`: reads the token from the address, and shows a button. Nothing happens until you press it.

## 6. `app/auth/callback/route.ts`: two kinds of links

Supabase's **standard** emails use another kind of link, which ends here, like Google's. It only works in the browser where you started. We use our own texts, but if someone resets them in Supabase,
signing up and "forgot password" still work.

## 7. The tests

`e2e/fake-services.mjs` got a pretend mailbox. The robot creates an account, reads its email, opens the link, forgets the password and gets a new one. One test asks the same questions as a
stranger, for an address with an account and one without, and compares the answers letter by letter.
