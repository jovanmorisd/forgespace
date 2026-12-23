"use client";

import { useActionState } from "react";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import { useFormAction } from "@/lib/use-form-action";
import { createProject, deleteAccount, deleteProject, updateProject } from "./actions";

export function NewProjectForm() {
  const { result, pending, formProps } = useFormAction(createProject);

  return (
    <form {...formProps} className="flex flex-col gap-3 rounded-2xl border border-black/10 p-5 dark:border-white/15">
      <h2 className="font-semibold">New project</h2>
      <ProjectFields />
      <ResultMessage result={result} />
      <div>
        <button type="submit" disabled={pending} className={`${button} bg-foreground text-background`}>
          {pending ? "Creating…" : "Create project"}
        </button>
      </div>
    </form>
  );
}

export function EditProjectForm({ id, name, description }: { id: string; name: string; description: string }) {
  const { result, pending, formProps } = useFormAction(updateProject);

  return (
    <details>
      <summary className="cursor-pointer text-sm text-zinc-500">Edit name and description</summary>
      <form {...formProps} className="mt-3 flex flex-col gap-3 rounded-2xl border border-black/10 p-5 dark:border-white/15">
        <input type="hidden" name="id" value={id} />
        <ProjectFields name={name} description={description} />
        <ResultMessage result={result} />
        <div>
          <button type="submit" disabled={pending} className={`${button} bg-foreground text-background`}>
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </details>
  );
}

function ProjectFields({ name, description }: { name?: string; description?: string }) {
  return (
    <>
      <label className="flex flex-col gap-1 text-sm">
        Name
        <input name="name" defaultValue={name} required maxLength={100} className={input} placeholder="e.g. Recipe sharing app" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>Description <span className="text-zinc-500">(optional)</span></span>
        <textarea name="description" defaultValue={description} maxLength={2000} rows={4} className={input} placeholder="What's the idea?" />
      </label>
    </>
  );
}

export function DeleteProjectButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteProject}
      onSubmit={(e) => {
        if (!confirm(`Delete "${name}" with its plans, board, documents and the questions about them? This can't be undone.`)) e.preventDefault();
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
        Permanently deletes your account, your workspace, and all your projects, plans, tasks, documents, chats and AI keys. This can&apos;t be undone.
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
