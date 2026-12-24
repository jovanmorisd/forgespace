import Link from "next/link";
import type { ReactNode } from "react";
import { StillScene } from "@/components/still-scene";
import { ThemeToggle } from "@/components/theme-toggle";

// The frame around all pages for getting into your account: the form on one side, the paper city on the other.
// The pages for "doesn't exist" and "something went wrong" use it too.
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid flex-1 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="title text-xl">ForgeSpace</Link>
          <ThemeToggle />
        </div>
        <div className="group mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 py-10">{children}</div>
      </div>
      <div className="relative overflow-hidden border-l border-line max-lg:hidden">
        <StillScene name="city" className="absolute inset-0 size-full object-cover object-[62%_50%]" />
      </div>
    </main>
  );
}
