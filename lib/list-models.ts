import "server-only";
import { z } from "zod";
import { guardedFetch } from "./guarded-fetch";
import { apiAddress, keyHeaders } from "./provider-api";
import type { Provider } from "./providers";

const googleList = z.object({
  models: z.array(z.object({ name: z.string(), supportedGenerationMethods: z.array(z.string()).default([]) })),
});
const otherLists = z.object({ data: z.array(z.object({ id: z.string() })) });

// Most providers don't say which models can chat, so leave out the ones whose name says they do something else.
const notForChat = /embed|whisper|tts|speech|audio|transcri|realtime|dall-e|image|imagen|video|veo|sora|moderation|rerank/i;

// Turns a provider's answer into a sorted list of model names. Throws if it isn't a model list.
export function chatModels(provider: Provider, answer: unknown) {
  const names =
    provider === "google"
      ? googleList
          .parse(answer)
          .models.filter((model) => model.supportedGenerationMethods.includes("generateContent"))
          .map((model) => model.name.replace("models/", ""))
      : otherLists.parse(answer).data.map((model) => model.id);
  return [...new Set(names)].filter((name) => !notForChat.test(name)).sort();
}

export async function listModels(provider: Provider, key: string, baseUrl: string | null) {
  // Google and Anthropic send short pages unless asked for more.
  const pageSize = { google: "?pageSize=1000", anthropic: "?limit=1000", openai: "", "openai-compatible": "" }[provider];
  const response = await guardedFetch(`${apiAddress(provider, baseUrl)}/models${pageSize}`, {
    headers: keyHeaders(provider, key),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`The model list answered with status ${response.status}`);
  return chatModels(provider, await response.json());
}
