"use client";

import { useActionState } from "react";
import { forgotPassword, signOut } from "@/app/auth/actions";
import { Dialog, useOpen } from "@/components/dialog";
import { button, input } from "@/components/form-styles";
import { Menu, MenuItem } from "@/components/menu";
import { DockLabel } from "@/components/nav";
import { ResultMessage } from "@/components/result-message";
import { useFormAction } from "@/lib/use-form-action";
import { deleteAccount, saveDetails } from "./actions";
import { AppearanceDialog } from "./appearance";

// The round button in the dock: who you are, your details, how the app looks, signing out, and deleting your account.
export function ProfileMenu({ name, email }: { name?: string; email: string }) {
  const details = useOpen();
  const appearance = useOpen();
  const deleting = useOpen();
  const letter = [...(name ?? email)][0]?.toUpperCase();

  return (
    <>
      <Menu label="Your profile" look="dock-item rounded-full bg-accent text-xl font-bold" trigger={<>{letter}<DockLabel name="Profile" text="Your details and the look" /></>}>
        <div className="px-3 pt-2 pb-3 break-words">
          {name && <p className="font-semibold">{name}</p>}
          <p className="text-sm text-soft">{email}</p>
        </div>
        <div className="border-y border-line py-1">
          <MenuItem icon="person" onClick={details.open}>Edit my details</MenuItem>
          <MenuItem icon="picture" onClick={appearance.open}>Appearance</MenuItem>
          <form action={signOut}>
            <MenuItem icon="signOut" type="submit">Sign out</MenuItem>
          </form>
        </div>
        <div className="pt-1">
          <MenuItem icon="delete" isDanger onClick={deleting.open}>Delete my account</MenuItem>
        </div>
      </Menu>
      {details.isOpen && <DetailsDialog name={name} email={email} onClose={details.close} />}
      {appearance.isOpen && <AppearanceDialog onClose={appearance.close} />}
      {deleting.isOpen && <DeleteAccountDialog onClose={deleting.close} />}
    </>
  );
}

function DetailsDialog({ name, email, onClose }: { name?: string; email: string; onClose: () => void }) {
  const { result, pending, formProps } = useFormAction(saveDetails, onClose);
  const [sent, sendLink, isSending] = useActionState(forgotPassword, undefined);

  return (
    <Dialog title="My details" onClose={onClose}>
      <form {...formProps} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 font-medium">
          Name
          <input name="name" defaultValue={name} required maxLength={60} autoComplete="name" className={input} />
        </label>
        <ResultMessage result={result} />
        <button type="submit" disabled={pending} className={`${button} btn-primary self-start`}>{pending ? "Saving…" : "Save"}</button>
      </form>
      <dl className="flex flex-col gap-4 border-t border-line pt-5">
        <div>
          <dt className="font-medium">Email</dt>
          <dd className="break-words text-soft">{email}</dd>
        </div>
        <div>
          <dt className="font-medium">Password</dt>
          <dd className="flex flex-col items-start gap-3 text-soft">
            To choose a new one, we send a link to your email.
            {!sent?.ok && (
              <form action={sendLink}>
                <input type="hidden" name="email" value={email} />
                <button type="submit" disabled={isSending} className={`${button} btn-quiet text-foreground`}>
                  {isSending ? "Sending…" : "Send me the link"}
                </button>
              </form>
            )}
            <ResultMessage result={sent?.ok ? { ok: true, message: "It's on its way. Look in your spam folder too." } : sent} />
          </dd>
        </div>
      </dl>
    </Dialog>
  );
}

function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const { result, pending, formProps } = useFormAction(deleteAccount);

  return (
    <Dialog title="Delete my account?" onClose={onClose}>
      <form {...formProps} className="flex flex-col gap-5">
        <p className="leading-7 text-soft">
          This deletes your account, and all your projects, plans, tasks, documents, chats and AI keys, for good. Nobody can bring them back, not
          even us.
        </p>
        <label className="flex flex-col gap-1.5 font-medium">
          Type DELETE to confirm
          <input name="confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} className={input} />
        </label>
        <ResultMessage result={result} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={`${button} btn-quiet`}>Cancel</button>
          <button type="submit" disabled={pending} className={`${button} btn-danger`}>{pending ? "Deleting…" : "Delete my account"}</button>
        </div>
      </form>
    </Dialog>
  );
}
