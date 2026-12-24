"use client";

import { useActionState } from "react";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import { useFormAction } from "@/lib/use-form-action";
import { createProject, deleteAccount, deleteProject, updateProject } from "./actions";

export function NewProjectForm() {
  const { result, pending, formProps } = useFormAction(createProject);

  return (
    <form {...formProps} className="card flex flex-col gap-3 p-5">
      <h2 className="font-semibold">New project</h2>
      <ProjectFields />
      <ResultMessage result={result} />
      <div>
        <button type="submit" disabled={pending} className={`${button} btn-primary`}>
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
      <summary className="cursor-pointer text-sm text-soft">Edit name and description</summary>
      <form {...formProps} className="card mt-3 flex flex-col gap-3 p-5">
        <input type="hidden" name="id" value={id} />
        <ProjectFields name={name} description={description} />
        <ResultMessage result={result} />
        <div>
          <button type="submit" disabled={pending} className={`${button} btn-primary`}>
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
        <span>Description <span className="text-soft">(optional)</span></span>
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
      <button type="submit" className="text-sm text-danger underline-offset-4 hover:underline">
        Delete
      </button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [result, action, pending] = useActionState(deleteAccount, undefined);

  return (
    <form action={action} className="flex max-w-xl flex-col gap-3 rounded-2xl border border-danger/50 p-5">
      <h2 className="font-semibold text-danger">Delete my account</h2>
      <p className="text-sm text-soft">
        Permanently deletes your account, your workspace, and all your projects, plans, tasks, documents, chats and AI keys. This can&apos;t be undone.
      </p>
      <label className="flex flex-col gap-1 text-sm">
        Type DELETE to confirm
        <input name="confirm" autoComplete="off" className={input} />
      </label>
      <ResultMessage result={result} />
      <div>
        <button type="submit" disabled={pending} className={`${button} press bg-[#b91c1c] text-white shadow-[0_3px_0_#7f1212]`}>
          {pending ? "Deleting…" : "Delete my account"}
        </button>
      </div>
    </form>
  );
}
