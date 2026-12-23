"use client";

import { useActionState, useState } from "react";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import { providers } from "@/lib/providers";
import { useFormAction } from "@/lib/use-form-action";
import { addKey, deleteKey, testSavedKey } from "./actions";

export function AddKeyForm() {
  const { result, pending, formProps } = useFormAction(addKey);
  const [isCustom, setIsCustom] = useState(false); // your own server also needs an address

  return (
    <form
      {...formProps}
      onReset={() => setIsCustom(false)}
      autoComplete="off"
      className="flex flex-col gap-3 rounded-2xl border border-black/10 p-5 dark:border-white/15"
    >
      <h2 className="font-semibold">Connect a key</h2>
      <label className="flex flex-col gap-1 text-sm">
        Provider
        <select
          name="provider"
          onChange={(e) => setIsCustom(e.target.value === "openai-compatible")}
          className={input}
        >
          {Object.entries(providers).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
      </label>
      {isCustom && (
        <label className="flex flex-col gap-1 text-sm">
          Server address
          <input
            name="baseUrl"
            type="url"
            required
            maxLength={300}
            className={input}
            placeholder="https://api.groq.com/openai/v1"
          />
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm">
        API key
        <input name="key" type="password" required maxLength={1000} className={input} />
      </label>
      <ResultMessage result={result} />
      <div>
        <button type="submit" disabled={pending} className={`${button} bg-foreground text-background`}>
          {pending ? "Testing and saving…" : "Test and save"}
        </button>
      </div>
    </form>
  );
}

export function SavedKeyButtons({ id, name }: { id: string; name: string }) {
  const [result, action, pending] = useActionState(testSavedKey, undefined);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-4 text-sm">
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" disabled={pending} className="underline-offset-4 hover:underline disabled:opacity-60">
            {pending ? "Testing…" : "Test"}
          </button>
        </form>
        <form
          action={deleteKey}
          onSubmit={(e) => {
            const warning = `Delete this ${name} key from ForgeSpace?\n\nThe key itself keeps working. To switch it off completely, also delete it on the provider's website.`;
            if (!confirm(warning)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="text-red-600 underline-offset-4 hover:underline dark:text-red-400">
            Delete
          </button>
        </form>
      </div>
      <ResultMessage result={result} />
    </div>
  );
}
