"use client";

import { useState } from "react";
import { button } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import type { Plan } from "@/lib/plan";
import { useFormAction } from "@/lib/use-form-action";
import { approvePlan, deletePlan } from "./actions";
import { PlanEditor } from "./plan-editor";
import { PlanView } from "./plan-view";

// A saved plan and what you can do with it. `board` says whose tasks are on the project's board right now.
export function SavedPlan({
  id,
  projectId,
  plan,
  board,
}: {
  id: number;
  projectId: string;
  plan: Plan;
  board: "empty" | "this plan" | "another plan";
}) {
  const [isEditing, setIsEditing] = useState(false);
  const { result, pending, formProps } = useFormAction(approvePlan);

  if (isEditing) return <PlanEditor projectId={projectId} plan={plan} onCancel={() => setIsEditing(false)} />;

  const thisPlan = (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="projectId" value={projectId} />
    </>
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {board === "this plan" ? (
          <p className="font-medium">✓ Approved: these tasks are on your board.</p>
        ) : (
          <form
            {...formProps}
            onSubmit={(e) => {
              const isSure =
                board === "empty" ||
                confirm("Replace the tasks on your board with this plan? Tasks with the same title keep their place. The others are removed.");
              if (isSure) formProps.onSubmit(e);
              else e.preventDefault();
            }}
          >
            {thisPlan}
            <button type="submit" disabled={pending} className={`${button} bg-foreground text-background`}>
              {pending ? "Filling your board…" : "Approve and put on the board"}
            </button>
          </form>
        )}
        <button type="button" onClick={() => setIsEditing(true)} className={`${button} border border-black/15 dark:border-white/20`}>
          Edit
        </button>
      </div>
      <ResultMessage result={result} />

      <PlanView plan={plan} />

      <form
        action={deletePlan}
        onSubmit={(e) => {
          if (!confirm(`Delete this plan? ${board === "this plan" ? "The tasks on your board stay. " : ""}This can't be undone.`)) e.preventDefault();
        }}
      >
        {thisPlan}
        <button type="submit" className="text-sm text-red-600 underline-offset-4 hover:underline dark:text-red-400">
          Delete this plan
        </button>
      </form>
    </>
  );
}
