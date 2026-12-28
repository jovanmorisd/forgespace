import Link from "next/link";
import { Suspense } from "react";
import { Backdrop } from "@/components/backdrop";
import { Nav } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { nameOf } from "@/lib/accounts";
import { currentUser } from "@/lib/supabase/server";
import { ProfileMenu } from "./profile";

// The frame around every signed-in page. It doesn't check the login: each page does that itself (requireUser),
// because Next.js doesn't run a layout again when you move between its pages.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <>
      {/* Like the menu: it needs the page's address, which is only known when someone visits. */}
      <Suspense fallback={null}><Backdrop /></Suspense>
      <header className="z-10 border-b border-line bg-background/80 backdrop-blur-md md:sticky md:top-0">
        <div className="flex items-center justify-between gap-4 px-4 py-2 sm:px-6">
          <Link href="/dashboard" className="title text-xl">ForgeSpace</Link>
          <div className="flex items-center gap-2">
            <Suspense fallback={<span className="size-11" />}><Profile /></Suspense>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="window flex max-w-5xl wide-page:max-w-[100rem] flex-1 flex-col px-4 sm:px-8">{children}</main>
      <Nav />
    </>
  );
}

async function Profile() {
  const user = await currentUser();
  return user && <ProfileMenu name={nameOf(user.claims)} email={user.claims.email ?? ""} />;
}
