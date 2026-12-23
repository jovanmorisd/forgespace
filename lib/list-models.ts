import "server-only";
import { z } from "zod";
import { guardedFetch } from "./guarded-fetch";
import { apiAddress, keyHeaders } from "./provider-api";
import type { Provider } from "./providers";

const googleList = z.object({
  models: z.array(z.object({ name: z.string(), supportedGenerationMethods: z.array(z.string()).default([]) })),
});
const otherLists = z.object({ data: z.array(z.object({ id: z.string() })) });

export type ModelKind = "chat" | "embedding";

// Most providers don't say what a model is for, so its name has to tell.
const forEmbedding = /embed|\b(bge|e5|gte|minilm)\b/i;
const notForChat = /embed|whisper|tts|speech|audio|transcri|realtime|dall-e|image|imagen|video|veo|sora|moderation|rerank/i;

// Turns a provider's answer into a sorted list of model names. Throws if it isn't a model list.
export function modelNames(provider: Provider, answer: unknown, kind: ModelKind) {
  const method = kind === "chat" ? "generateContent" : "embedContent";
  const names =
    provider === "google"
      ? googleList
          .parse(answer)
          .models.filter((model) => model.supportedGenerationMethods.includes(method))
          .map((model) => model.name.replace("models/", ""))
      : otherLists.parse(answer).data.map((model) => model.id);
  return [...new Set(names)].filter((name) => (kind === "chat" ? !notForChat.test(name) : forEmbedding.test(name))).sort();
}

export async function listModels(provider: Provider, key: string, baseUrl: string | null, kind: ModelKind) {
  // Google and Anthropic send short pages unless asked for more.
  const pageSize = { google: "?pageSize=1000", anthropic: "?limit=1000", openai: "", "openai-compatible": "" }[provider];
  const response = await guardedFetch(`${apiAddress(provider, baseUrl)}/models${pageSize}`, {
    headers: keyHeaders(provider, key),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`The model list answered with status ${response.status}`);
  return modelNames(provider, await response.json(), kind);
}
