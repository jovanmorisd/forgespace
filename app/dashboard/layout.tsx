import Link from "next/link";
import { Nav } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";

// The frame around every signed-in page. It doesn't check the login: each page does that itself (requireUser),
// because Next.js doesn't run a layout again when you move between its pages.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <>
      <header className="z-10 border-b border-line bg-background sm:sticky sm:top-0">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 px-4 py-3 sm:px-8">
          <Link href="/dashboard" className="title text-xl">ForgeSpace</Link>
          <div className="max-sm:order-last max-sm:-mx-3 max-sm:w-full sm:ml-auto"><Nav /></div>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-8">{children}</main>
    </>
  );
}
