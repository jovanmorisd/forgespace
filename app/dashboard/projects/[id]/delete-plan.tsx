"use client";

import { deletePlan } from "./actions";

export function DeletePlanButton({ id, projectId }: { id: number; projectId: string }) {
  return (
    <form
      action={deletePlan}
      onSubmit={(e) => {
        if (!confirm("Delete this plan? This can't be undone.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="projectId" value={projectId} />
      <button type="submit" className="text-sm text-red-600 underline-offset-4 hover:underline dark:text-red-400">
        Delete this plan
      </button>
    </form>
  );
}
