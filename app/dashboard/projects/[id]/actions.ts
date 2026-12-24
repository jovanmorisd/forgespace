"use server";

import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError } from "@/lib/log";
import { hasTasks, planShape } from "@/lib/plan";
import { requireUser } from "@/lib/supabase/server";
import { planId, projectId } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// Saves an edited plan as a new version, so the plan it came from stays as it was. Returns only if something went wrong.
export async function savePlan(project: string, edited: unknown): Promise<ActionResult> {
  const id = projectId.safeParse(project);
  const plan = planShape.safeParse(edited);
  if (!id.success || !plan.success) return { ok: false, message: "This plan can't be saved. Refresh the page and try again." };
  if (!hasTasks(plan.data)) return { ok: false, message: "A plan needs at least one task." };

  const { supabase } = await requireUser();
  // RLS only finds the user's own projects.
  const { data: owner, error: ownerError } = await supabase.from("projects").select("workspace_id").eq("id", id.data).maybeSingle();
  if (!owner && !ownerError) return { ok: false, message: "This project doesn't exist anymore." };
  const { data: saved, error } = ownerError
    ? { data: null, error: ownerError }
    : await supabase.from("plans").insert({ project_id: id.data, workspace_id: owner!.workspace_id, content: plan.data }).select("id").single();
  if (error) return { ok: false, message: explainDbError("savePlan", error, "Couldn't save the plan. Please try again.") };

  redirect(`/dashboard/projects/${id.data}?plan=${saved.id}`); // a new address, so the page starts at the top, near "Approve"
}

// The moment a plan becomes real: only now do its tasks go on the board.
export async function approvePlan(formData: FormData): Promise<ActionResult> {
  const plan = planId.safeParse(formData.get("id"));
  const project = projectId.safeParse(formData.get("projectId"));
  if (!plan.success || !project.success) return { ok: false, message: "This plan doesn't exist anymore. Refresh the page." };

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("approve_plan", { id_of_plan: plan.data }); // RLS applies inside too
  if (error) return { ok: false, message: explainDbError("approvePlan", error, "Couldn't fill your board. Refresh the page and try again.") };

  redirect(`/dashboard/projects/${project.data}/board`);
}

export async function deletePlan(formData: FormData): Promise<ActionResult> {
  const plan = planId.safeParse(formData.get("id"));
  const project = projectId.safeParse(formData.get("projectId"));
  if (!plan.success || !project.success) return { ok: false, message: "This plan doesn't exist anymore. Refresh the page." };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for plans outside the caller's workspaces.
  const { error } = await supabase.from("plans").delete().eq("id", plan.data);
  if (error) return { ok: false, message: explainDbError("deletePlan", error, "Couldn't delete this plan. Please try again.") };
  redirect(`/dashboard/projects/${project.data}`); // the deleted plan's own address leads nowhere now
}
