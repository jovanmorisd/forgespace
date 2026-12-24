"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ActionResult } from "@/lib/action-result";
import { useFormAction } from "@/lib/use-form-action";
import { button } from "./form-styles";
import { Icon } from "./icons";
import { ResultMessage } from "./result-message";

// A window on top of the page. Show it with {isOpen && <Dialog …>}: closing it also throws away what was typed in it.
// The browser's own <dialog> keeps the keyboard inside, closes with Esc, and afterwards puts the focus back.
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={box}
      aria-label={title}
      // In development React opens everything twice, so the message about the first closing arrives when it's open again.
      onClose={(e) => !e.currentTarget.open && onClose()}
      className="dialog"
    >
      <h2 className="title pr-10 text-2xl break-words">{title}</h2>
      {children}
      {/* Last in the code, so the first field gets the focus and not this button. */}
      <button type="button" onClick={onClose} aria-label="Close" className="round-button absolute top-4 right-4">
        <Icon name="close" />
      </button>
    </dialog>
  );
}

// A question before something is thrown away. `children` says what will be gone, `values` go along with the action.
export function ConfirmDialog({
  title,
  action,
  values,
  label = "Delete",
  busy = "Deleting…",
  onClose,
  children,
}: {
  title: string;
  action: (form: FormData) => Promise<ActionResult>;
  values: Record<string, string | number>;
  label?: string;
  busy?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { result, pending, formProps } = useFormAction(action, onClose);

  return (
    <Dialog title={title} onClose={onClose}>
      <form {...formProps} className="flex flex-col gap-5">
        {Object.entries(values).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <div className="flex flex-col gap-3 leading-7 text-soft">{children}</div>
        <ResultMessage result={result} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={`${button} btn-quiet`}>Cancel</button>
          <button type="submit" disabled={pending} className={`${button} btn-danger`}>{pending ? busy : label}</button>
        </div>
      </form>
    </Dialog>
  );
}

// For things that can be open or closed, like a dialog.
export function useOpen() {
  const [isOpen, setIsOpen] = useState(false);
  return { isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) };
}
