"use client";

import { useState } from "react";
import { ConfirmDialog, useOpen } from "@/components/dialog";
import { button } from "@/components/form-styles";
import { Menu, MenuItem } from "@/components/menu";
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
  const replacing = useOpen();
  const deleting = useOpen();
  const values = { id, projectId };

  if (isEditing) return <PlanEditor projectId={projectId} plan={plan} onCancel={() => setIsEditing(false)} />;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {board === "this plan" ? (
          <p className="font-medium">✓ Approved: these tasks are on your board.</p>
        ) : board === "another plan" ? (
          <button type="button" onClick={replacing.open} className={`${button} btn-primary max-sm:w-full`}>Approve and put on the board</button>
        ) : (
          <form {...formProps} className="max-sm:w-full">
            {Object.entries(values).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
            <button type="submit" disabled={pending} className={`${button} btn-primary max-sm:w-full`}>
              {pending ? "Filling your board…" : "Approve and put on the board"}
            </button>
          </form>
        )}
        <button type="button" onClick={() => setIsEditing(true)} className={`${button} btn-quiet`}>
          Edit
        </button>
        <Menu label="More for this plan">
          <MenuItem icon="delete" isDanger onClick={deleting.open}>Delete this plan</MenuItem>
        </Menu>
      </div>
      <ResultMessage result={result} />

      <PlanView plan={plan} />

      {replacing.isOpen && (
        <ConfirmDialog
          title="Replace the tasks on your board?"
          action={approvePlan}
          values={values}
          label="Replace them"
          busy="Filling your board…"
          onClose={replacing.close}
        >
          <p>Tasks with the same title keep their place. The others are removed.</p>
        </ConfirmDialog>
      )}
      {deleting.isOpen && (
        <ConfirmDialog title="Delete this plan?" action={deletePlan} values={values} onClose={deleting.close}>
          <p>{board === "this plan" && "The tasks on your board stay. "}This can&apos;t be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
