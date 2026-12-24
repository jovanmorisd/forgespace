"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { chatId, projectId } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// A new chat only needs a fresh address. It's saved together with its first answer.
export async function newChat(formData: FormData) {
  await requireUser();
  const project = projectId.safeParse(formData.get("project")); // only for questions about a project's documents
  redirect(`/dashboard/chat/${randomUUID()}${project.success ? `?project=${project.data}` : ""}`);
}

export async function deleteChat(formData: FormData): Promise<ActionResult> {
  const id = chatId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: id.error.issues[0].message };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for chats outside the caller's workspaces. Its messages go with it.
  const { error } = await supabase.from("chats").delete().eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("deleteChat", error, "Couldn't delete this chat. Please try again.") };
  refresh();
  return { ok: true, message: "Deleted." };
}
