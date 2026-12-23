import "server-only";
import { ReadableStream } from "node:stream/web";
import { after } from "next/server";
import {
  consumeStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type ModelMessage,
  type UIMessageChunk,
} from "ai";
import type { CallStats } from "./call-stats";
import type { Source } from "./citations";
import { explainAiError } from "./explain-ai-error";
import { languageModel } from "./language-model";
import { logCall } from "./log-call";
import { providers } from "./providers";
import { recordAnswer, type TokenCounts } from "./record-answer";
import { unlockKey } from "./saved-keys";
import { currentUser } from "./supabase/server";

export const refuse = (status: number, message: string) => new Response(message, { status });

// The first step of every AI request: who is asking, and with which of their keys?
export async function openKey(keyId: string) {
  const user = await currentUser();
  if (!user) return refuse(401, "You're signed out. Refresh the page to sign in again.");
  const { supabase, claims } = user;
  // We save at the end, maybe minutes from now, when login cookies can't be changed anymore.
  // So a login that's about to expire is renewed first.
  if (claims.exp * 1000 - Date.now() < 400_000) await supabase.auth.refreshSession();

  const saved = await unlockKey(supabase, keyId, { willSave: true });
  return saved.ok ? { supabase, saved, keyId } : refuse(saved.status, saved.message);
}

async function* withSources(sources: Source[], pieces: AsyncIterable<UIMessageChunk>): AsyncGenerator<UIMessageChunk> {
  yield { type: "data-sources", data: sources };
  yield* pieces;
}

// The second step: asks the model, streams its answer to the browser and logs the call.
export function streamAnswer({
  request,
  access: { supabase, saved, keyId },
  model,
  instructions,
  messages,
  sources,
  save,
}: {
  request: Request;
  access: Exclude<Awaited<ReturnType<typeof openKey>>, Response>;
  model: string;
  instructions?: string;
  messages: ModelMessage[];
  sources?: Source[]; // the passages the answer can name. The browser gets them first.
  // Runs once at the end, unless there was no answer at all. Returns a message for the user if something went wrong.
  save: (answer: string, call: { status: CallStats["status"]; id?: number }) => Promise<string | undefined>;
}) {
  let errorCode: number | null = null;
  const explain = (error: unknown) => {
    const problem = explainAiError(error, saved.baseUrl ? "The server" : providers[saved.provider], saved.key);
    errorCode = problem.code;
    return problem.message;
  };

  const logAndSave = async (call: CallStats, answer: string) => {
    const id = await logCall(supabase, { ...saved, keyId }, call, errorCode);
    if (answer) return save(answer, { status: call.status, id });
  };

  const result = streamText({
    model: languageModel(saved.provider, saved.key, saved.baseUrl, model),
    instructions,
    messages,
    abortSignal: request.signal, // pressing Stop also stops the provider, so the user doesn't pay for the rest
    timeout: { totalMs: 280_000, firstChunkMs: 120_000, chunkMs: 60_000 }, // must stay under the routes' maxDuration
    maxRetries: 0, // silent retries would use up free plans
    providerOptions: { openai: { store: false } }, // OpenAI keeps a copy of every conversation unless told not to
    onError: () => {}, // the default writes the whole conversation into our logs
  });

  const pieces = toUIMessageStream({
    stream: result.stream,
    sendReasoning: false,
    messageMetadata: ({ part }): TokenCounts | undefined =>
      part.type === "finish"
        ? { input_tokens: part.totalUsage.inputTokens ?? null, output_tokens: part.totalUsage.outputTokens ?? null }
        : undefined,
    onError: explain,
  }) as unknown as AsyncIterable<UIMessageChunk>; // Node can loop over any stream, TypeScript's browser types don't know that
  const recorded = recordAnswer(pieces, { model, wasStopped: () => request.signal.aborted, explain, save: logAndSave });

  return createUIMessageStreamResponse({
    stream: ReadableStream.from(sources ? withSources(sources, recorded) : recorded) as globalThis.ReadableStream<UIMessageChunk>,
    // A second reader runs to the end even if the browser is gone, and after() keeps the server awake for it.
    // That way a stopped or abandoned answer is still logged and saved.
    consumeSseStream: ({ stream }) => after(consumeStream({ stream })),
  });
}
