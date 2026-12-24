"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog, Dialog, useOpen } from "@/components/dialog";
import { button, input } from "@/components/form-styles";
import { Icon } from "@/components/icons";
import { Menu, MenuItem } from "@/components/menu";
import { ResultMessage } from "@/components/result-message";
import type { ActionResult } from "@/lib/action-result";
import { providers } from "@/lib/providers";
import { reach, useFormAction } from "@/lib/use-form-action";
import { addKey, deleteKey, testSavedKey } from "./actions";

// For the first key the form is right on the page. After that it's behind a button.
export function AddKey({ isFirst }: { isFirst: boolean }) {
  const [saved, setSaved] = useState<ActionResult>();
  const dialog = useOpen();

  function done(result: ActionResult) {
    setSaved(result);
    dialog.close();
  }

  return (
    <>
      <ResultMessage result={saved} />
      {isFirst ? (
        <section className="card flex flex-col gap-4 p-5">
          <h2 className="font-semibold">Connect a key</h2>
          <KeyForm whenDone={done} />
        </section>
      ) : (
        <button
          type="button"
          onClick={() => {
            setSaved(undefined);
            dialog.open();
          }}
          className={`${button} btn-primary gap-2 self-start`}
        >
          <Icon name="add" />
          Connect another key
        </button>
      )}
      {dialog.isOpen && (
        <Dialog title="Connect a key" onClose={dialog.close}>
          <KeyForm whenDone={done} />
        </Dialog>
      )}
    </>
  );
}

function KeyForm({ whenDone }: { whenDone: (result: ActionResult) => void }) {
  const { result, pending, formProps } = useFormAction(addKey, whenDone);
  const [isCustom, setIsCustom] = useState(false); // your own server also needs an address

  return (
    <form {...formProps} onReset={() => setIsCustom(false)} autoComplete="off" className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-medium">
        Provider
        <select name="provider" onChange={(e) => setIsCustom(e.target.value === "openai-compatible")} className={input}>
          {Object.entries(providers).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
      </label>
      {isCustom && (
        <label className="flex flex-col gap-1.5 font-medium">
          Server address
          <input name="baseUrl" type="url" required maxLength={300} className={input} placeholder="https://api.groq.com/openai/v1" />
        </label>
      )}
      <label className="flex flex-col gap-1.5 font-medium">
        API key
        <input name="key" type="password" required maxLength={1000} className={input} />
      </label>
      <ResultMessage result={result} />
      <button type="submit" disabled={pending} className={`${button} btn-primary self-start`}>
        {pending ? "Testing and saving…" : "Test and save"}
      </button>
    </form>
  );
}

// The top line of a saved key with its three dots, and below the line what a test found out.
export function SavedKey({ id, name }: { id: string; name: string }) {
  const [result, setResult] = useState<ActionResult>();
  const [isTesting, startTest] = useTransition();
  const deleting = useOpen();

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 pt-2 leading-6 font-semibold">{name}</h3>
        <div className="-mr-2">
          <Menu label={`More for this ${name} key`}>
            <MenuItem
              icon="test"
              onClick={() =>
                startTest(async () => {
                  const result = await reach(testSavedKey(id));
                  startTest(() => setResult(result)); // after an "await", React needs to be told again
                })
              }
            >
              Test this key
            </MenuItem>
            <MenuItem icon="delete" isDanger onClick={deleting.open}>Delete key</MenuItem>
          </Menu>
        </div>
      </div>
      {isTesting ? <p role="status" className="text-sm text-soft">Testing…</p> : <ResultMessage result={result} />}
      {deleting.isOpen && (
        <ConfirmDialog title="Delete this key?" action={deleteKey} values={{ id }} onClose={deleting.close}>
          <p>ForgeSpace forgets this {name} key.</p>
          <p>The key itself keeps working. To switch it off completely, also delete it on the provider&apos;s website.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
