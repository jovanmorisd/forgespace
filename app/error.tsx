"use client";

import { button } from "@/components/form-styles";

// Shown when a page breaks in a way we didn't expect. The details go to the server log, never to the visitor.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main role="alert" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        This page couldn&apos;t be shown. What you saved before is still there.
      </p>
      <div>
        <button type="button" onClick={() => retry()} className={`${button} bg-foreground text-background`}>Try again</button>
      </div>
    </main>
  );
}
