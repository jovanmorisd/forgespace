"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError } from "@/lib/log";
import { getWorkspaceId, requireUser } from "@/lib/supabase/server";
import { projectId, repoId, repoLink } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// Remembers that a GitHub repo belongs to a project. Our server never opens the link: the browser does (lib/github.ts).
export async function importRepo(formData: FormData): Promise<ActionResult> {
  const project = projectId.safeParse(formData.get("project"));
  const repo = repoLink.safeParse(formData.get("link"));
  if (!project.success) return { ok: false, message: project.error.issues[0].message };
  if (!repo.success) return { ok: false, message: repo.error.issues[0].message };

  const { supabase } = await requireUser();
  const workspaceId = await getWorkspaceId(supabase);
  if (!workspaceId) return { ok: false, message: "Your workspace wasn't found. Try signing out and in again." };

  const { error } = await supabase.from("project_repos").insert({ project_id: project.data, workspace_id: workspaceId, repo: repo.data });
  if (error?.code === "23505") return { ok: false, message: "This repo is already in your project." };
  if (error) return { ok: false, message: explainDbError("importRepo", error, "Couldn't save this. Please try again.") };
  refresh();
  return { ok: true, message: "Imported.", id: repo.data };
}

export async function removeRepo(formData: FormData): Promise<ActionResult> {
  const id = repoId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: id.error.issues[0].message };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for repos outside the caller's workspaces.
  const { error } = await supabase.from("project_repos").delete().eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("removeRepo", error, "Couldn't remove this repo. Please try again.") };
  refresh();
  return { ok: true, message: "Removed." };
}
