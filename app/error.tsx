"use client";

import { button } from "@/components/form-styles";
import Frame from "./(account)/layout";

// Shown when a page breaks in a way we didn't expect. The details go to the server log, never to the visitor.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <Frame>
      <div role="alert" className="flex flex-col gap-4">
        <h1 className="title text-4xl sm:text-5xl">Something went wrong</h1>
        <p className="text-soft">
          This page couldn&apos;t be shown. What you saved before is still there.
        </p>
      </div>
      <button type="button" onClick={() => retry()} className={`${button} btn-primary self-start`}>Try again</button>
    </Frame>
  );
}
