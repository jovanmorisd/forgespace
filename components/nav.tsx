"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "./icons";

const pages = [
  { href: "/dashboard", name: "Projects", text: "Your ideas, plans and boards", icon: "projects", color: "bg-[#1b4fd0]", also: "/dashboard/projects/" },
  { href: "/dashboard/chat", name: "Chat", text: "Ask the AI anything", icon: "chat", color: "bg-[#0e7a55]", also: "/dashboard/chat/" },
  { href: "/dashboard/keys", name: "AI keys", text: "Connect your own AI", icon: "keys", color: "bg-[#a35a06]" },
  { href: "/dashboard/usage", name: "Usage", text: "How much AI you used", icon: "usage", color: "bg-[#b23221]" },
] as const;

// The menu of the signed-in pages: a dock at the bottom, like on a Mac. Only icons, and pointing at one says what it is.
export function Nav() {
  return (
    // Some addresses (/dashboard/chat/…) are only known when someone visits. Until then, show the menu without a mark.
    <Suspense fallback={<Dock />}>
      <MarkedDock />
    </Suspense>
  );
}

function MarkedDock() {
  return <Dock path={usePathname()} />;
}

function Dock({ path = "" }: { path?: string }) {
  return (
    <nav aria-label="ForgeSpace" className="dock">
      {pages.map(({ href, name, text, icon, color, ...page }) => (
        <Link key={href} href={href} aria-label={name} aria-current={path === href ? "page" : "also" in page && path.startsWith(page.also)} className={`dock-item ${color}`}>
          <Icon name={icon} />
          <span aria-hidden="true">
            <b>{name}</b>
            <small>{text}</small>
          </span>
        </Link>
      ))}
    </nav>
  );
}
