import "server-only";
import { embedMany } from "ai";
import { embeddingModel } from "./language-model";
import type { Provider } from "./providers";

type Access = { provider: Exclude<Provider, "anthropic">; key: string; baseUrl: string | null };

// Asks the provider for one embedding per text. An embedding is a list of numbers that says what a text is about:
// texts about the same thing get similar numbers, even if they use other words.
// `title` is the name of the document the texts come from. Without it, the texts are questions.
export async function embedTexts({ provider, key, baseUrl }: Access, model: string, texts: string[], title?: string) {
  const { embeddings, usage } = await embedMany({
    model: embeddingModel(provider, key, baseUrl, model),
    // Google's models want to know which texts are questions and which are to be found. The newer one wants it in the text itself.
    values: model.endsWith("gemini-embedding-2")
      ? texts.map((text) => (title ? `title: ${title} | text: ${text}` : `task: question answering | query: ${text}`))
      : texts,
    providerOptions: model === "gemini-embedding-001" ? { google: { taskType: title ? "RETRIEVAL_DOCUMENT" : "QUESTION_ANSWERING" } } : undefined,
    // These models can answer with fewer numbers, which is nearly as good and takes a quarter of the space.
    dimensions: /gemini-embedding|text-embedding-3/.test(model) ? 768 : undefined,
    maxRetries: 0, // silent retries would use up free plans
    abortSignal: AbortSignal.timeout(title ? 60_000 : 15_000), // someone is waiting for the answer to a question
  });
  const fits = embeddings.every(({ length }) => length > 0 && length <= 4096); // what the database can store
  return { embeddings: fits ? embeddings : undefined, tokens: Number.isFinite(usage.tokens) ? usage.tokens : null };
}
