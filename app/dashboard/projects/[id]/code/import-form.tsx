"use client";

import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import type { ActionResult } from "@/lib/action-result";
import { listFiles } from "@/lib/github";
import { useFormAction } from "@/lib/use-form-action";
import { repoLink } from "@/lib/validation";
import { importRepo } from "./actions";

// Looks at GitHub first, so a link that doesn't work is never saved.
async function checkAndImport(form: FormData): Promise<ActionResult> {
  const repo = repoLink.safeParse(form.get("link"));
  if (!repo.success) return { ok: false, message: repo.error.issues[0].message };
  try {
    await listFiles(repo.data);
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  return importRepo(form);
}

export function ImportForm({ projectId, whenDone }: { projectId: string; whenDone?: (result: ActionResult) => void }) {
  const { result, pending, formProps } = useFormAction(checkAndImport, whenDone);

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="project" value={projectId} />
      <label className="flex flex-col gap-1.5 font-medium">
        Link of your GitHub repo
        <input name="link" required maxLength={1000} inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="https://github.com/you/your-app" className={input} />
      </label>
      <ResultMessage result={result} />
      <button type="submit" disabled={pending} className={`${button} btn-primary self-start`}>{pending ? "Looking at GitHub…" : "Import"}</button>
      <p className="text-sm leading-6 text-soft">
        This works with public repos. ForgeSpace only reads and can&apos;t change anything on GitHub. We save the link, but never your code.
      </p>
    </form>
  );
}
