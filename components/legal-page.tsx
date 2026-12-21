import Link from "next/link";
import type { ReactNode } from "react";

// Shared frame for the Privacy and Terms pages.
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-8">
      <Link href="/" className="text-lg font-semibold tracking-tight">
        ForgeSpace
      </Link>
      <article className="py-10 leading-7 text-zinc-700 dark:text-zinc-300 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_p]:my-3">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
        <p className="text-sm text-zinc-500">Last updated: {updated}</p>
        {children}
      </article>
    </main>
  );
}
