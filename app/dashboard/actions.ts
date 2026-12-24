"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { explainAuthError } from "@/lib/accounts";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError, logAuthError, logDbError } from "@/lib/log";
import { getWorkspaceId, requireUser } from "@/lib/supabase/server";
import { deleteConfirmation, displayName, projectId, projectInput } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// Opens the new project when it worked, so it returns only if something went wrong.
export async function createProject(formData: FormData): Promise<ActionResult> {
  const parsed = projectInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { supabase } = await requireUser();
  const workspaceId = await getWorkspaceId(supabase);
  if (!workspaceId) return { ok: false, message: "Your workspace wasn't found. Try signing out and in again." };

  const { data: created, error } = await supabase.from("projects").insert({ workspace_id: workspaceId, ...parsed.data }).select("id").single();
  if (error) return { ok: false, message: explainDbError("createProject", error, "Couldn't save the project. Please try again.") };

  redirect(`/dashboard/projects/${created.id}`);
}

export async function updateProject(formData: FormData): Promise<ActionResult> {
  const id = projectId.safeParse(formData.get("id"));
  const parsed = projectInput.safeParse({ name: formData.get("name"), description: formData.get("description") ?? "" });
  if (!id.success) return { ok: false, message: id.error.issues[0].message };
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const { supabase } = await requireUser();
  // RLS only lets this reach the user's own projects.
  const { error } = await supabase.from("projects").update(parsed.data).eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("updateProject", error, "Couldn't save the project. Please try again.") };

  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteProject(formData: FormData): Promise<ActionResult> {
  const id = projectId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: id.error.issues[0].message };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for projects outside the caller's workspaces.
  const { error } = await supabase.from("projects").delete().eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("deleteProject", error, "Couldn't delete this project. Please try again.") };
  redirect("/dashboard"); // it may be the page of the project itself, and that's gone now
}

export async function saveDetails(formData: FormData): Promise<ActionResult> {
  const name = displayName.safeParse(formData.get("name"));
  if (!name.success) return { ok: false, message: name.error.issues[0].message };

  const { supabase } = await requireUser();
  const { error } = await supabase.auth.updateUser({ data: { display_name: name.data } });
  if (error) {
    logAuthError("save details", error);
    return { ok: false, message: explainAuthError(error.code) };
  }
  await supabase.auth.refreshSession(); // our pages read the name from the login token, so get a new one
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteAccount(formData: FormData): Promise<ActionResult> {
  const confirmed = deleteConfirmation.safeParse(formData.get("confirm"));
  if (!confirmed.success) return { ok: false, message: confirmed.error.issues[0].message };

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    logDbError("deleteAccount", error);
    return { ok: false, message: "Couldn't delete your account. Please try again." };
  }

  // The account and its sessions are already gone; this just clears the cookies in this browser.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
