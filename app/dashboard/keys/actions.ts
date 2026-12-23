"use server";

import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { decrypt, encrypt } from "@/lib/crypto";
import { logDbError } from "@/lib/log";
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
  if (error) {
    logDbError("addKey", error);
    return { ok: false, message: "Couldn't save the key. Please try again." };
  }

  refresh();
  return { ok: true, message: `Saved. ${check.message}` };
}

export async function testSavedKey(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const gone = { ok: false, message: "This key isn't saved anymore. Refresh the page." };
  const id = keyId.safeParse(formData.get("id"));
  if (!id.success) return gone;

  const { supabase } = await requireUser();
  const { data: saved, error } = await supabase
    .from("api_keys")
    .select("workspace_id, provider, base_url, encrypted_key")
    .eq("id", id.data)
    .maybeSingle();
  if (error) {
    logDbError("testSavedKey", error);
    return { ok: false, message: "Couldn't load the key. Please try again." };
  }
  if (!saved) return gone;

  let key: string;
  try {
    key = decrypt(saved.encrypted_key, [saved.workspace_id, saved.provider, saved.base_url]);
  } catch (error) {
    // The row was changed, or it was locked with a different KEY_ENCRYPTION_SECRET.
    console.error("[keys] can't decrypt:", (error as Error).message);
    return { ok: false, message: "This key can't be unlocked anymore. Delete it and add it again." };
  }
  return testKey(saved.provider, key, saved.base_url);
}

export async function deleteKey(formData: FormData) {
  const id = keyId.safeParse(formData.get("id"));
  if (!id.success) return;

  const { supabase } = await requireUser();
  // RLS makes this a no-op for keys outside the caller's workspaces.
  const { error } = await supabase.from("api_keys").delete().eq("id", id.data);
  if (error) logDbError("deleteKey", error);
  refresh();
}
