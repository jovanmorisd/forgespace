import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// A Supabase client for server code (pages, Server Actions, Route Handlers).
// It reads and writes the login session through cookies. Create a new one per request.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Pages can't set cookies. That's fine: proxy.ts refreshes the session for them.
          }
        },
      },
    },
  );
}
