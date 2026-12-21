# Phase 2: The Claude Code Prompt

```text
Build Phase 2 of ForgeSpace: Google sign-in with Supabase Auth.
Read CLAUDE.md, docs/00-project/decisions.md, and these docs before coding:
- node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md (cacheComponents is ON)
- node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md (middleware is now "proxy")
- Supabase's current Next.js server-side auth guide (publishable key, getClaims)

GOAL
"Sign in with Google" on the landing page → private /dashboard showing the user's name → Sign out.

CONSTRAINTS
- Zero cost. Install @supabase/supabase-js and @supabase/ssr with --save-exact.
- Env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Add .env.example and un-ignore it.
- Never use the service_role/secret key. Never use getSession() on the server: use getClaims().
- Keep the landing page static. Proxy matcher: only /dashboard/:path* (saves free-plan invocations).
- Never put a URL from the query string into a redirect (no open redirects).
- Use user_metadata for display only, never for permissions.

STEPS
1. lib/supabase/server.ts: createServerClient with cookies() getAll/setAll (try/catch), import "server-only".
2. proxy.ts: refresh the session; no claims → redirect to "/".
3. app/auth/actions.ts ("use server"): signInWithGoogle (redirectTo = request origin + /auth/callback),
   signOut (then redirect "/").
4. app/auth/callback/route.ts: exchangeCodeForSession → /dashboard, otherwise → /auth/error.
5. app/auth/error/page.tsx: friendly message + link home.
6. app/dashboard/page.tsx: header + <Suspense> around an async Account component that calls getClaims
   again (defense in depth), shows name/email, and has a Sign out form.
7. Turn the landing page button into <form action={signInWithGoogle}>.

DONE WHEN
- npm run lint and npm run build pass ("/" stays ○ Static)
- Sign in → dashboard → sign out works locally against the dev project
- /dashboard while signed out redirects to "/"

DO NOT
- Create database tables (Phase 3). Add a browser Supabase client (not needed yet). Commit without asking.
```

## What's new in this prompt compared to Phase 1

- **"Read these docs first"**: Next.js 16 renamed middleware to proxy, and Supabase changed its key names. An
  agent that works from memory would write outdated code.
- **Security rules spelled out** (getClaims, no open redirects, no service key). Agents don't reliably add these unless asked.
- **A cost rule** (proxy matcher). Agents don't think about your free-plan limits unless told.
