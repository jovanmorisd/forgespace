"use client";

import type { ReactNode } from "react";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import type { ActionResult } from "@/lib/action-result";
import { listFiles } from "@/lib/github";
import { useFormAction } from "@/lib/use-form-action";
import { repoLink } from "@/lib/validation";
import { connectCode } from "./actions";

// Looks at GitHub first, so a link that doesn't work is never saved.
async function checkAndConnect(form: FormData): Promise<ActionResult> {
  const repo = repoLink.safeParse(form.get("link"));
  if (!repo.success) return { ok: false, message: repo.error.issues[0].message };
  try {
    await listFiles(repo.data);
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  return connectCode(form);
}

export function Connect({ projectId, name, back }: { projectId: string; name: string; back: ReactNode }) {
  const { result, pending, formProps } = useFormAction(checkAndConnect);

  return (
    <div className="flex flex-col gap-8 py-10">
      <section className="flex flex-col gap-2">
        {back}
        <h1 className="title text-4xl break-words">Code of {name}</h1>
        <p className="max-w-2xl leading-7 text-soft">Is your code on GitHub? Then connect it, and you can look through all its files right here, next to your plan.</p>
      </section>
      <form {...formProps} className="card flex max-w-2xl flex-col gap-4 p-5 sm:p-6">
        <input type="hidden" name="id" value={projectId} />
        <label className="flex flex-col gap-1.5 font-medium">
          Link of your GitHub project
          <input name="link" required maxLength={1000} inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="https://github.com/you/your-app" className={input} />
        </label>
        <ResultMessage result={result} />
        <button type="submit" disabled={pending} className={`${button} btn-primary self-start`}>{pending ? "Looking at GitHub…" : "Show my code"}</button>
        <p className="text-sm leading-6 text-soft">
          This works with public projects. ForgeSpace only reads and can&apos;t change anything on GitHub. We save the link, but never your code.
        </p>
      </form>
    </div>
  );
}
