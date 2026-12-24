"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "./icons";

const pages = [
  { href: "/dashboard", name: "Projects", icon: "projects", also: "/dashboard/projects/" },
  { href: "/dashboard/chat", name: "Chat", icon: "chat", also: "/dashboard/chat/" },
  { href: "/dashboard/keys", name: "AI keys", icon: "keys" },
  { href: "/dashboard/usage", name: "Usage", icon: "usage" },
] as const;

// The menu of the signed-in pages, with the page you're on marked.
export function Nav() {
  return (
    // Some addresses (/dashboard/chat/…) are only known when someone visits. Until then, show the menu without a mark.
    <Suspense fallback={<Links />}>
      <MarkedLinks />
    </Suspense>
  );
}

function MarkedLinks() {
  return <Links path={usePathname()} />;
}

function Links({ path = "" }: { path?: string }) {
  return (
    <nav aria-label="ForgeSpace" className="tabs">
      {pages.map(({ href, name, icon, ...page }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : "also" in page && path.startsWith(page.also)}
          className="flex min-h-11 items-center justify-center gap-2 px-4 max-sm:flex-1 max-sm:flex-col max-sm:gap-0.5 max-sm:px-1 max-sm:py-1.5 max-sm:text-xs"
        >
          <Icon name={icon} />
          {name}
        </Link>
      ))}
    </nav>
  );
}
