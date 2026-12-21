# Phase 2: Design

## The sign-in flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as ForgeSpace (Vercel)
    participant S as Supabase Auth
    participant G as Google
    B->>F: Click "Sign in with Google" (Server Action)
    F->>S: signInWithOAuth(google, redirectTo=/auth/callback)
    S-->>F: Google sign-in URL (+ PKCE secret saved in cookie)
    F-->>B: Redirect to Google
    B->>G: Choose account, approve
    G-->>B: Redirect to Supabase
    B->>S: (Supabase checks with Google)
    S-->>B: Redirect to /auth/callback?code=...
    B->>F: GET /auth/callback?code=...
    F->>S: exchangeCodeForSession(code + PKCE secret)
    S-->>F: Session tokens
    F-->>B: Set session cookies, redirect to /dashboard
```

## Visiting the dashboard

```mermaid
flowchart LR
    A[Request /dashboard] --> P{proxy.ts<br/>getClaims}
    P -- valid session --> D[Dashboard page<br/>checks again, shows name]
    P -- no / bad session --> H[Redirect to /]
```

## Routes

| Route | Type | Who can open it |
|---|---|---|
| `/` | Static page + Server Action (sign in) | Everyone |
| `/auth/callback` | Route Handler (GET) | Google's redirect |
| `/auth/error` | Static page | Everyone |
| `/dashboard` | Partly static page, account part streamed | Signed-in users only |

No database tables yet. Supabase keeps users in its own private `auth.users` table. Our tables start in Phase 3.

## Security notes

| Risk | Protection |
|---|---|
| Stolen sign-in code | PKCE: the code only works together with the secret in the original browser's cookie |
| Faked redirect address | Supabase's Redirect URL allow-list; the callback always goes to `/dashboard` |
| Forged / edited session cookie | `getClaims()` verifies the token's signature |
| Proxy misconfigured | The dashboard checks the session again by itself |
| Google Client Secret leak | It lives only in the Supabase dashboard, never in code or Git |
| Users editing their own name | `user_metadata` is used for display only, never for permissions |

## Environments

| | Your PC | Live site |
|---|---|---|
| Supabase project | `forgespace-dev` | `forgespace-prod` |
| Settings live in | `.env.local` | Vercel → Environment Variables |
| Site URL | `http://localhost:3000` | `https://forgespaceai.vercel.app` |
