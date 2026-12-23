"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { listModels } from "@/lib/list-models";
import { logDbError } from "@/lib/log";
import { unlockKey } from "@/lib/saved-keys";
import { requireUser } from "@/lib/supabase/server";
import { chatId, keyId } from "@/lib/validation";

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

export async function loadModels(id: string): Promise<{ models: string[]; problem?: string }> {
  const parsed = keyId.safeParse(id);
  if (!parsed.success) return { models: [], problem: "Choose a key first." };

  const { supabase } = await requireUser();
  const saved = await unlockKey(supabase, parsed.data);
  if (!saved.ok) return { models: [], problem: saved.message };
  try {
    return { models: await listModels(saved.provider, saved.key, saved.baseUrl) };
  } catch {
    // Don't show or log the technical error: it could repeat the request, key included.
    return { models: [], problem: "Couldn't load the list of models. Type a model's name yourself, or test this key on the AI keys page." };
  }
}
