"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { projectId, repoLink } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// Remembers which GitHub project belongs to this one. Our server never opens the link: the browser does (lib/github.ts).
export async function connectCode(formData: FormData): Promise<ActionResult> {
  const repo = repoLink.safeParse(formData.get("link"));
  if (!repo.success) return { ok: false, message: repo.error.issues[0].message };
  return saveRepo(formData.get("id"), repo.data);
}

export async function disconnectCode(formData: FormData): Promise<ActionResult> {
  return saveRepo(formData.get("id"), null);
}

async function saveRepo(project: unknown, repo: string | null): Promise<ActionResult> {
  const id = projectId.safeParse(project);
  if (!id.success) return { ok: false, message: id.error.issues[0].message };

  const { supabase } = await requireUser();
  // RLS only lets this reach the user's own projects.
  const { error } = await supabase.from("projects").update({ repo }).eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("saveRepo", error, "Couldn't save this. Please try again.") };
  refresh();
  return { ok: true, message: "Saved." };
}
