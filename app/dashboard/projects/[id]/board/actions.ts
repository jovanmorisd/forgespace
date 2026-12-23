"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { taskMove, type TaskStatus } from "@/lib/validation";

export async function moveTask(id: number, status: TaskStatus): Promise<ActionResult> {
  const move = taskMove.safeParse({ id, status });
  if (!move.success) return { ok: false, message: "This task can't be moved there." };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for tasks outside the caller's workspaces.
  const { data, error } = await supabase.from("tasks").update({ status: move.data.status }).eq("id", move.data.id).select("id");
  if (error) return { ok: false, message: explainDbError("moveTask", error, "Couldn't move the task. Please try again.") };
  refresh();
  // Approving a plan in another tab replaces all tasks.
  if (!data.length) return { ok: false, message: "Your board changed in the meantime. This is the current one." };
  return { ok: true, message: "Moved." };
}
