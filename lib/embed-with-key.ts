import "server-only";
import { embedTexts } from "./embed";
import { explainAiError } from "./explain-ai-error";
import { logCall } from "./log-call";
import { providers } from "./providers";
import { unlockKey } from "./saved-keys";
import type { Supabase } from "./supabase/server";

type Problem = { message: string; status: number; isBusy?: boolean }; // isBusy: the provider had too many requests, so waiting helps

// Gets embeddings with one of the user's keys and logs the call. Leave out `title` for questions.
export async function embedWithKey(
  supabase: Supabase,
  keyId: string,
  model: string,
  texts: string[],
  title?: string,
): Promise<{ embeddings: number[][] } | Problem> {
  const saved = await unlockKey(supabase, keyId, { willSave: true });
  if (!saved.ok) return { message: saved.message, status: saved.status };
  if (saved.provider === "anthropic") return { message: "Anthropic has no embedding models. Add the document again with another key.", status: 400 };

  const startedAt = Date.now();
  let problem: { message: string; code: number | null } | undefined;
  const { embeddings, tokens } = await embedTexts({ ...saved, provider: saved.provider }, model, texts, title).catch((error) => {
    problem = explainAiError(error, saved.baseUrl ? "The server" : providers[saved.provider], saved.key);
    return { embeddings: undefined, tokens: null };
  });
  if (!embeddings) problem ??= { message: "This model's answer can't be used for searching. Add the document again with another model.", code: null };

  await logCall(
    supabase,
    { ...saved, keyId },
    { model, status: problem ? "failed" : "ok", input_tokens: tokens, output_tokens: null, first_token_ms: null, total_ms: Date.now() - startedAt },
    problem?.code ?? null,
  );
  if (embeddings) return { embeddings };
  return problem!.code === 429 ? { message: problem!.message, status: 429, isBusy: true } : { message: problem!.message, status: 502 };
}
