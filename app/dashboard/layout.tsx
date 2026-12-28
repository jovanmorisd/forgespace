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
        <div className="mx-auto grid w-full max-w-5xl wide-page:max-w-7xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
          <Link href="/dashboard" className="title justify-self-start text-xl">ForgeSpace</Link>
          <div className="max-md:order-last max-md:col-span-2"><Nav /></div>
          <div className="flex items-center justify-end gap-2">
            <Suspense fallback={<span className="size-11" />}><Profile /></Suspense>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl wide-page:max-w-7xl flex-1 flex-col px-4 sm:px-8">{children}</main>
    </>
  );
}

async function Profile() {
  const user = await currentUser();
  return user && <ProfileMenu name={nameOf(user.claims)} email={user.claims.email ?? ""} />;
}
