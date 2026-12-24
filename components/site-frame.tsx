import Link from "next/link";
import { button } from "./form-styles";
import { ThemeToggle } from "./theme-toggle";

// The top and bottom of the pages everyone can read: home, privacy and terms.
export const wide = "mx-auto w-full max-w-6xl px-5 sm:px-8";

export function SiteHeader() {
  return (
    <header className={`${wide} flex items-center justify-between py-5`}>
      <Link href="/" className="title text-xl">ForgeSpace</Link>
      <div className="flex items-center gap-3">
        {/* Without prefetch: visitors who only look around shouldn't use up free-plan function calls (see proxy.ts). */}
        <Link href="/sign-in" prefetch={false} className={`${button} btn-quiet`}>Sign in</Link>
        <ThemeToggle />
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className={`${wide} flex flex-wrap gap-x-6 gap-y-3 py-10 text-soft`}>
      <span className="mr-auto max-sm:w-full">ForgeSpace is free for everyone.</span>
      <Link href="/privacy" className="link">Privacy</Link>
      <Link href="/terms" className="link">Terms</Link>
      <a href="https://github.com/jovanmorisd/forgespace/issues" className="link">Report a problem</a>
    </footer>
  );
}
