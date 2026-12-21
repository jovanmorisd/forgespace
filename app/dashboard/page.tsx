import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";

export default function Dashboard() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-8">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold tracking-tight">ForgeSpace</span>
        <ThemeToggle />
      </header>

      {/* Reading the login cookie happens per request, so this part streams in after the page frame. */}
      <Suspense fallback={<p className="py-20 text-zinc-500">Loading your account…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const supabase = await createClient();
  // getClaims() checks the login token's signature. Never trust getSession() on the server.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/");

  // Name and picture come from Google. Display only: never use user_metadata to decide permissions.
  const name = (claims.user_metadata?.full_name as string | undefined) ?? claims.email;

  return (
    <section className="flex flex-col gap-6 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">Welcome, {name}</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        You&apos;re signed in as {claims.email}. Your projects will live here from Phase 3.
      </p>
      <form action={signOut}>
        <button
          type="submit"
          className="h-11 rounded-full border border-black/10 px-5 font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
        >
          Sign out
        </button>
      </form>
    </section>
  );
}
