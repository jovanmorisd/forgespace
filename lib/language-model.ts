import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { guardedFetch } from "./guarded-fetch";
import type { Provider } from "./providers";

// One way to talk to every provider, always with the user's own key and always through the guard.
export function languageModel(provider: Provider, key: string, baseUrl: string | null, model: string) {
  const settings = { apiKey: key, fetch: guardedFetch };
  if (provider === "google") return createGoogle(settings)(model);
  if (provider === "openai") return createOpenAI(settings)(model);
  if (provider === "anthropic") return createAnthropic(settings)(model);
  return createOpenAICompatible({ ...settings, name: "custom", baseURL: baseUrl!, includeUsage: true })(model);
}

// The same for embeddings. Anthropic has no models for that.
export function embeddingModel(provider: Exclude<Provider, "anthropic">, key: string, baseUrl: string | null, model: string) {
  const settings = { apiKey: key, fetch: guardedFetch };
  if (provider === "google") return createGoogle(settings).embeddingModel(model);
  if (provider === "openai") return createOpenAI(settings).embeddingModel(model);
  return createOpenAICompatible({ ...settings, name: "custom", baseURL: baseUrl! }).embeddingModel(model);
}
