import "server-only";
import type { CallStats } from "./call-stats";
import { logDbError } from "./log";
import type { Provider } from "./providers";
import type { Supabase } from "./supabase/server";

// Adds one AI call to the usage log. Returns its id, or nothing if that failed: then only the log is incomplete.
export async function logCall(
  supabase: Supabase,
  used: { workspaceId: string; provider: Provider; keyId: string },
  call: CallStats,
  errorCode: number | null,
) {
  const { data, error } = await supabase
    .from("model_calls")
    .insert({ ...call, workspace_id: used.workspaceId, provider: used.provider, api_key_id: used.keyId, error_code: errorCode })
    .select("id")
    .single();
  if (error) logDbError("log AI call", error);
  return data?.id as number | undefined;
}
