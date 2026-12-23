"use server";

import { redirect } from "next/navigation";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { planId, projectId } from "@/lib/validation";

export async function deletePlan(formData: FormData) {
  const plan = planId.safeParse(formData.get("id"));
  const project = projectId.safeParse(formData.get("projectId"));
  if (!plan.success || !project.success) return;

  const { supabase } = await requireUser();
  // RLS makes this a no-op for plans outside the caller's workspaces.
  const { error } = await supabase.from("plans").delete().eq("id", plan.data);
  if (error) logDbError("deletePlan", error);
  redirect(`/dashboard/projects/${project.data}`); // the deleted plan's own address leads nowhere now
}
