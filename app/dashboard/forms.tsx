"use client";

import { useActionState } from "react";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import { useFormAction } from "@/lib/use-form-action";
import { createProject, deleteAccount, deleteProject } from "./actions";

export function NewProjectForm() {
  const { result, pending, formProps } = useFormAction(createProject);

  return (
    <form {...formProps} className="flex flex-col gap-3 rounded-2xl border border-black/10 p-5 dark:border-white/15">
      <h2 className="font-semibold">New project</h2>
      <label className="flex flex-col gap-1 text-sm">
        Name
        <input name="name" required maxLength={100} className={input} placeholder="e.g. Recipe sharing app" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Description <span className="text-zinc-500">(optional)</span>
        <textarea name="description" maxLength={2000} rows={3} className={input} placeholder="What's the idea?" />
      </label>
      <ResultMessage result={result} />
      <div>
        <button type="submit" disabled={pending} className={`${button} bg-foreground text-background`}>
          {pending ? "Creating…" : "Create project"}
        </button>
      </div>
    </form>
  );
}

export function DeleteProjectButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteProject}
      onSubmit={(e) => {
        if (!confirm(`Delete "${name}" and its plans? This can't be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-sm text-red-600 underline-offset-4 hover:underline dark:text-red-400">
        Delete
      </button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [result, action, pending] = useActionState(deleteAccount, undefined);

  return (
    <form action={action} className="flex flex-col gap-3 rounded-2xl border border-red-500/40 p-5">
      <h2 className="font-semibold text-red-600 dark:text-red-400">Delete my account</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Permanently deletes your account, your workspace, and all your projects, plans, chats and AI keys. This can&apos;t be undone.
      </p>
      <label className="flex flex-col gap-1 text-sm">
        Type DELETE to confirm
        <input name="confirm" autoComplete="off" className={input} />
      </label>
      <ResultMessage result={result} />
      <div>
        <button type="submit" disabled={pending} className={`${button} bg-red-600 text-white`}>
          {pending ? "Deleting…" : "Delete my account"}
        </button>
      </div>
    </form>
  );
}
