import "server-only";
import { decrypt } from "./crypto";
import { logDbError } from "./log";
import { providers, type Provider } from "./providers";
import type { Supabase } from "./supabase/server";

// The user's keys to choose from, the newest first. Null if they couldn't be loaded.
export async function listKeys(supabase: Supabase) {
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, provider, base_url, last_four")
    .order("created_at", { ascending: false });
  if (error) {
    logDbError("listKeys", error);
    return null;
  }
  return (data as { id: string; provider: Provider; base_url: string | null; last_four: string }[]).map((key) => ({
    id: key.id,
    name: `${key.base_url ? new URL(key.base_url).host : providers[key.provider]}${key.last_four && ` (ends in ${key.last_four})`}`,
  }));
}

// Loads one of the user's keys and unlocks it. Use the result right away: never log it, store it or send it to the browser.
export async function unlockKey(supabase: Supabase, id: string) {
  const { data, error } = await supabase
    .from("api_keys")
    .select("workspace_id, provider, base_url, encrypted_key")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    logDbError("unlockKey", error);
    return { ok: false as const, message: "Couldn't load the key. Please try again." };
  }
  if (!data) return { ok: false as const, message: "This key isn't saved anymore. Refresh the page." };

  try {
    return {
      ok: true as const,
      provider: data.provider as Provider,
      baseUrl: data.base_url as string | null,
      workspaceId: data.workspace_id as string,
      key: decrypt(data.encrypted_key, [data.workspace_id, data.provider, data.base_url]),
    };
  } catch (error) {
    // The row was changed, or it was locked with a different KEY_ENCRYPTION_SECRET.
    console.error("[keys] can't decrypt:", (error as Error).message);
    return { ok: false as const, message: "This key can't be unlocked anymore. Delete it and add it again." };
  }
}
