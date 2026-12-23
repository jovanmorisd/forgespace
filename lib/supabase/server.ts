import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logDbError } from "@/lib/log";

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

// Every signed-in page and Server Action starts here. Visitors who aren't signed in are sent to the home page.
export async function requireUser() {
  await io(); // Supabase looks at the clock, so Next.js must never run the rest ahead of time
  const supabase = await createClient();
  // getClaims() checks the login token's signature. Never trust getSession() on the server.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");
  return { supabase, claims: data.claims };
}

// RLS only returns the caller's own memberships, so this is always their workspace.
export async function getWorkspaceId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.from("workspace_members").select("workspace_id").limit(1).maybeSingle();
  if (error) logDbError("read workspace", error);
  return data?.workspace_id as string | undefined;
}
