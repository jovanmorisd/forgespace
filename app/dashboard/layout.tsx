import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

// The frame around every signed-in page. It doesn't check the login: each page does that itself (requireUser),
// because Next.js doesn't run a layout again when you move between its pages.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-lg font-semibold tracking-tight">ForgeSpace</span>
        <nav className="flex items-center gap-4 text-sm sm:gap-6">
          <Link href="/dashboard" className="underline-offset-4 hover:underline">Projects</Link>
          <Link href="/dashboard/chat" className="underline-offset-4 hover:underline">Chat</Link>
          <Link href="/dashboard/keys" className="underline-offset-4 hover:underline">AI keys</Link>
          <Link href="/dashboard/usage" className="underline-offset-4 hover:underline">Usage</Link>
          <ThemeToggle />
        </nav>
      </header>
      {children}
    </main>
  );
}
