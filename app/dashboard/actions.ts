"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { logDbError } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";
import { deleteConfirmation, projectId, projectInput } from "@/lib/validation";

export type FormState = { error?: string } | undefined;

// Every action checks the session itself: Server Actions are public endpoints anyone can call.
async function signedInClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");
  return supabase;
}

export async function createProject(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = projectInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await signedInClient();
  // RLS only returns the caller's own memberships, so this is always their workspace.
  const { data: membership, error: memberError } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .limit(1)
    .maybeSingle();
  if (memberError) logDbError("createProject: read workspace", memberError);
  if (!membership) return { error: "Your workspace wasn't found. Try signing out and in again." };

  const { error } = await supabase.from("projects").insert({ workspace_id: membership.workspace_id, ...parsed.data });
  if (error) {
    logDbError("createProject: insert", error);
    return { error: "Couldn't save the project. Please try again." };
  }

  refresh();
}

export async function deleteProject(formData: FormData) {
  const id = projectId.safeParse(formData.get("id"));
  if (!id.success) return;

  const supabase = await signedInClient();
  // RLS makes this a no-op for projects outside the caller's workspaces.
  const { error } = await supabase.from("projects").delete().eq("id", id.data);
  if (error) logDbError("deleteProject", error);
  refresh();
}

export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const confirmed = deleteConfirmation.safeParse(formData.get("confirm"));
  if (!confirmed.success) return { error: confirmed.error.issues[0].message };

  const supabase = await signedInClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    logDbError("deleteAccount", error);
    return { error: "Couldn't delete your account. Please try again." };
  }

  // The account and its sessions are already gone; this just clears the cookies in this browser.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
