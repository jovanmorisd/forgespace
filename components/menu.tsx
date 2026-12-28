"use client";

import { useId, type ReactNode } from "react";
import { Icon } from "./icons";

// A button that opens a small list right below it. The browser's "popover" keeps it on top of everything, and closes
// it with Esc or a click somewhere else. `label` is for screen readers.
export function Menu({ label, trigger, children }: { label: string; trigger?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={label} title={label} className="round-button shrink-0">
        {trigger ?? <Icon name="more" />}
      </button>
      {/* Closes before the click does its work, so the focus is back on the button when a dialog opens. */}
      <div id={id} popover="auto" className="menu" onClickCapture={(e) => (e.target as Element).closest("button, a") && e.currentTarget.hidePopover()}>
        {children}
      </div>
    </>
  );
}

export function MenuItem({ icon, isDanger, onClick, type = "button", children }: {
  icon: Parameters<typeof Icon>[0]["name"];
  isDanger?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  children: ReactNode;
}) {
  return (
    <button type={type} onClick={onClick} className={`menu-item ${isDanger ? "text-danger" : ""}`}>
      <Icon name={icon} />
      {children}
    </button>
  );
}
