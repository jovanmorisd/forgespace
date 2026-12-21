# Phase 2: Code Walkthrough

## New and changed files

```
ForgeSpace/
├── proxy.ts                     ← NEW: the bouncer before /dashboard
├── lib/supabase/server.ts       ← NEW: makes a Supabase client for server code
├── app/
│   ├── page.tsx                 ← CHANGED: real sign-in button
│   ├── auth/
│   │   ├── actions.ts           ← NEW: signInWithGoogle, signOut
│   │   ├── callback/route.ts    ← NEW: trades Google's code for a session
│   │   └── error/page.tsx       ← NEW: "sign-in didn't work"
│   └── dashboard/page.tsx       ← NEW: private page
├── .env.example                 ← NEW: which settings the app needs
└── .gitignore                   ← CHANGED: allow .env.example to be committed
```

---

## `lib/supabase/server.ts`

```ts
import "server-only";
```
If browser code ever imports this file, the **build fails**. A cheap safety net that keeps server code on the server.

```ts
const cookieStore = await cookies();
return createServerClient(URL, KEY, { cookies: { getAll, setAll } });
```
Supabase needs to **read** cookies (who's signed in?) and **write** them (new or refreshed session). We hand it two
small functions that do exactly that using Next.js's `cookies()`.

`setAll` has a `try/catch` because **pages** aren't allowed to set cookies, only Server Actions, Route Handlers
and the proxy can. When a page tries, we ignore it; the proxy handles refreshing.

---

## `app/auth/actions.ts`

```ts
"use server";
```
Every exported function in this file becomes a **Server Action**.

```ts
const origin = (await headers()).get("origin");   // e.g. https://forgespaceai.vercel.app
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: "google",
  options: { redirectTo: `${origin}/auth/callback` },
});
if (error || !data.url) redirect("/auth/error");
redirect(data.url);                                // off to Google's sign-in page
```
- Using the request's own origin means the same code works on `localhost` and on the live site.
- Could someone fake the origin? Supabase only redirects to addresses on its **Redirect URLs allow-list** (Setup
  Step C), so a fake origin gets rejected.
- `signInWithOAuth` also stores the PKCE secret in a cookie (see learn.md §2).

```ts
export async function signOut() {
  await supabase.auth.signOut();   // ends the session at Supabase + clears cookies
  redirect("/");
}
```

---

## `app/auth/callback/route.ts`

```ts
export async function GET(request: Request) {
  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/dashboard`);
  }
  return NextResponse.redirect(`${origin}/auth/error`);
}
```
Google → Supabase → **here** with `?code=...`. Trade the code for a session (saved as cookies), then go to the dashboard.
Anything missing or wrong → error page. We always send people to `/dashboard` and never to an address taken
from the URL, which prevents an "open redirect" trick.

---

## `proxy.ts`

```ts
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(URL, KEY, { cookies: { getAll, setAll } });
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.redirect(home);
  return response;
}
export const config = { matcher: ["/dashboard/:path*"] };
```
- `NextResponse.next()` = "carry on to the page".
- `setAll` copies refreshed cookies onto both the request (so the page sees them) and the response (so the browser saves them).
- No valid session → redirect to `/`.
- Supabase warns: put **no code** between creating the client and `getClaims()`, or users get logged out at random.

---

## `app/dashboard/page.tsx`

```tsx
<Suspense fallback={<p>Loading your account…</p>}>
  <Account />
</Suspense>
```
The frame shows instantly, and `<Account />` streams in (learn.md §9).

```tsx
const { data } = await supabase.auth.getClaims();
const claims = data?.claims;
if (!claims) redirect("/");
```
Checked **again** here, even though the proxy already checked. That's **defense in depth**: if the proxy's
matcher is ever changed by mistake, the page still protects itself.

```tsx
const name = (claims.user_metadata?.full_name as string | undefined) ?? claims.email;
```
Google's display name, or the email if there's no name. `user_metadata` can be edited by the user, so we only
**display** it and never use it to decide permissions.

---

## `app/page.tsx` (changed)

The disabled button became a form whose `action` is the Server Action. The page is still **static**: nothing
in it reads cookies, so it costs nothing to serve.

## `components/legal-page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`

```tsx
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
```
A **reusable component with props**. Props are inputs, like function arguments. `children` is whatever you put
between `<LegalPage>` and `</LegalPage>`. Both pages share the same frame and styling, so it's written once.

```tsx
className="... [&_h2]:text-xl [&_li]:list-disc ..."
```
Tailwind **arbitrary variants**: `[&_h2]:text-xl` means "every `<h2>` inside me gets `text-xl`". That styles all
the headings and lists in the text without adding a class to each one.

```tsx
export const metadata: Metadata = { title: "Privacy Policy · ForgeSpace" };
```
Each page can set its own browser-tab title.

**The content is a promise.** The privacy page lists exactly what we store today, and says it will be updated
**before** new features store new data. Whenever a phase adds stored data (projects, keys, documents), updating
this page is part of that phase's checklist.

## `.env.example` and `.gitignore`

`.gitignore` ignores every `.env*` file. The new line `!.env.example` makes one exception for the template,
which contains no real values.
