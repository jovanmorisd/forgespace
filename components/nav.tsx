"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const pages = [
  { href: "/dashboard", name: "Projects", also: "/dashboard/projects/" },
  { href: "/dashboard/chat", name: "Chat", also: "/dashboard/chat/" },
  { href: "/dashboard/keys", name: "AI keys" },
  { href: "/dashboard/usage", name: "Usage" },
];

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
    <nav className="flex gap-1">
      {pages.map(({ href, name, also }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : !!also && path.startsWith(also)}
          className="flex min-h-11 items-center rounded-xl px-3 font-medium text-soft hover:text-foreground aria-[current=page]:bg-surface aria-[current=page]:text-foreground aria-[current=true]:bg-surface aria-[current=true]:text-foreground sm:px-4"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
