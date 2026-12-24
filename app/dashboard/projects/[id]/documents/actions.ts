"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { explainDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { documentId, documentInput } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.

// Saves the text of a PDF. The browser has already read and split it, so everything is checked again here.
export async function addDocument(document: unknown): Promise<ActionResult> {
  const input = documentInput.safeParse(document);
  if (!input.success) return { ok: false, message: input.error.issues[0].message };
  const { projectId, keyId, model, name, pages, pieces } = input.data;

  const { supabase } = await requireUser();
  const { data: id, error } = await supabase.rpc("add_document", {
    to_project: projectId, // RLS only finds the user's own projects
    doc_name: name,
    page_count: pages,
    with_key: keyId,
    embedding_model: model,
    chunks: pieces,
  });
  if (error) return { ok: false, message: explainDbError("addDocument", error, "Couldn't save this document. Refresh the page and try again.") };
  refresh();
  return { ok: true, message: "Saved.", id };
}

export async function deleteDocument(formData: FormData): Promise<ActionResult> {
  const id = documentId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: id.error.issues[0].message };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for documents outside the caller's workspaces. Its pieces go with it.
  const { error } = await supabase.from("documents").delete().eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("deleteDocument", error, "Couldn't delete this document. Please try again.") };
  refresh();
  return { ok: true, message: "Deleted." };
}
