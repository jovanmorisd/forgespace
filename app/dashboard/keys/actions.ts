"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { encrypt } from "@/lib/crypto";
import { listModels, type ModelKind } from "@/lib/list-models";
import { explainDbError } from "@/lib/log";
import { overLimit, unlockKey } from "@/lib/saved-keys";
import { getWorkspaceId, requireUser } from "@/lib/supabase/server";
import { testKey } from "@/lib/test-key";
import { keyId, keyInput } from "@/lib/validation";

// Every action calls requireUser() itself: Server Actions are public endpoints anyone can call.
// Never log or return a key here, not even part of an error message.

export async function addKey(formData: FormData): Promise<ActionResult> {
  const parsed = keyInput.safeParse({
    provider: formData.get("provider"),
    key: formData.get("key"),
    baseUrl: formData.get("baseUrl"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { provider, key, baseUrl } = parsed.data;

  const { supabase } = await requireUser();
  const workspaceId = await getWorkspaceId(supabase);
  if (!workspaceId) return { ok: false, message: "Your workspace wasn't found. Try signing out and in again." };

  const limit = await overLimit(supabase, { willSave: false });
  if (limit) return { ok: false, message: limit };
  const check = await testKey(provider, key, baseUrl);
  if (!check.ok) return check;

  let encryptedKey: string;
  try {
    encryptedKey = encrypt(key, [workspaceId, provider, baseUrl]);
  } catch (error) {
    console.error("[keys] can't encrypt:", (error as Error).message); // KEY_ENCRYPTION_SECRET is missing or wrong
    return { ok: false, message: "ForgeSpace can't store keys right now. Please try again later." };
  }

  const { error } = await supabase.from("api_keys").insert({
    workspace_id: workspaceId,
    provider,
    base_url: baseUrl,
    encrypted_key: encryptedKey,
    last_four: key.length < 12 ? "" : key.slice(-4), // four characters would give away most of a short key
  });
  if (error) return { ok: false, message: explainDbError("addKey", error, "Couldn't save the key. Please try again.") };

  refresh();
  return { ok: true, message: `Saved. ${check.message}` };
}

export async function testSavedKey(savedId: string): Promise<ActionResult> {
  const id = keyId.safeParse(savedId);
  if (!id.success) return { ok: false, message: "This key isn't saved anymore. Refresh the page." };

  const { supabase } = await requireUser();
  const saved = await unlockKey(supabase, id.data);
  return saved.ok ? testKey(saved.provider, saved.key, saved.baseUrl) : { ok: false, message: saved.message };
}

export async function deleteKey(formData: FormData): Promise<ActionResult> {
  const id = keyId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "This key isn't saved anymore. Refresh the page." };

  const { supabase } = await requireUser();
  // RLS makes this a no-op for keys outside the caller's workspaces.
  const { error } = await supabase.from("api_keys").delete().eq("id", id.data);
  if (error) return { ok: false, message: explainDbError("deleteKey", error, "Couldn't delete this key. Please try again.") };
  refresh();
  return { ok: true, message: "Deleted." };
}

export async function loadModels(id: string, kind: ModelKind): Promise<{ models: string[]; problem?: string }> {
  const parsed = keyId.safeParse(id);
  if (!parsed.success) return { models: [], problem: "Choose a key first." };

  const { supabase } = await requireUser();
  const saved = await unlockKey(supabase, parsed.data);
  if (!saved.ok) return { models: [], problem: saved.message };
  try {
    const models = await listModels(saved.provider, saved.key, saved.baseUrl, kind === "embedding" ? "embedding" : "chat");
    const isMissing = kind === "embedding" && !models.length;
    return { models, problem: isMissing ? "This key seems to have no embedding models. Choose another key. Google Gemini has free ones." : undefined };
  } catch {
    // Don't show or log the technical error: it could repeat the request, key included.
    return { models: [], problem: "Couldn't load the list of models. Type a model's name yourself, or test this key on the AI keys page." };
  }
}
