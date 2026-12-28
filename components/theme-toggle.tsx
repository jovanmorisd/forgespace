"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { putLookBack, saveLook } from "@/lib/look";

// `look` and `children` are for another place than the corner of a page, like the dock.
export function ThemeToggle({ look = "round-button border border-line", children }: { look?: string; children?: ReactNode }) {
  useLayoutEffect(putLookBack, []);

  return (
    <button
      type="button"
      onClick={() => saveLook("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark")}
      aria-label="Switch between light and dark mode"
      title={children ? undefined : "Switch between light and dark mode"}
      className={look}
    >
      {/* Moon shows in light mode, sun in dark mode: CSS picks, so server and browser HTML match. */}
      <svg className="size-5 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg className="hidden size-5 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {children}
    </button>
  );
}
