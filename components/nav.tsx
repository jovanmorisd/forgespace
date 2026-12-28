"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Icon } from "./icons";

const pages = [
  { href: "/dashboard", name: "Projects", text: "Your ideas, plans and boards", icon: "projects", color: "bg-[#1b4fd0]", also: "/dashboard/projects/" },
  { href: "/dashboard/chat", name: "Chat", text: "Ask the AI anything", icon: "chat", color: "bg-[#0e7a55]", also: "/dashboard/chat/" },
  { href: "/dashboard/keys", name: "AI keys", text: "Connect your own AI", icon: "keys", color: "bg-[#a35a06]" },
  { href: "/dashboard/usage", name: "Usage", text: "How much AI you used", icon: "usage", color: "bg-[#b23221]" },
] as const;

// The menu of the signed-in pages: a dock at the bottom, like on a Mac. Only icons, and pointing at one says what it is.
// `children` stand behind the pages, after a thin line. Each one is a "dock-item" (app/globals.css) with a DockLabel in it.
export function Nav({ children }: { children: ReactNode }) {
  return (
    // Some addresses (/dashboard/chat/…) are only known when someone visits. Until then, show the menu without a mark.
    <Suspense fallback={<Dock>{children}</Dock>}>
      <MarkedDock>{children}</MarkedDock>
    </Suspense>
  );
}

function MarkedDock({ children }: { children: ReactNode }) {
  return <Dock path={usePathname()}>{children}</Dock>;
}

// Only for the eyes: the button or link around it needs an aria-label.
export function DockLabel({ name, text }: { name: string; text: string }) {
  return (
    <span aria-hidden="true">
      <b>{name}</b>
      <small>{text}</small>
    </span>
  );
}

function Dock({ path = "", children }: { path?: string; children: ReactNode }) {
  return (
    <nav aria-label="ForgeSpace" className="dock">
      {pages.map(({ href, name, text, icon, color, ...page }) => (
        <Link key={href} href={href} aria-label={name} aria-current={path === href ? "page" : "also" in page && path.startsWith(page.also)} className={`dock-item ${color}`}>
          <Icon name={icon} />
          <DockLabel name={name} text={text} />
        </Link>
      ))}
      <span aria-hidden="true" className="mb-1.5 h-8 self-end border-l border-foreground/25" />
      {children}
    </nav>
  );
}
