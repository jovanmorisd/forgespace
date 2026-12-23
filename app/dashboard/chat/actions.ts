"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { chatId } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// A new chat only needs a fresh address. It's saved together with its first answer.
export async function newChat() {
  await requireUser();
  redirect(`/dashboard/chat/${randomUUID()}`);
}

export async function deleteChat(formData: FormData) {
  const id = chatId.safeParse(formData.get("id"));
  if (!id.success) return;

  const { supabase } = await requireUser();
  // RLS makes this a no-op for chats outside the caller's workspaces. Its messages go with it.
  const { error } = await supabase.from("chats").delete().eq("id", id.data);
  if (error) logDbError("deleteChat", error);
  refresh();
}
