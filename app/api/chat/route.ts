import { ReadableStream } from "node:stream/web";
import { after } from "next/server";
import { consumeStream, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessageChunk } from "ai";
import type { CallStats } from "@/lib/call-stats";
import { explainAiError } from "@/lib/explain-ai-error";
import { languageModel } from "@/lib/language-model";
import { logDbError } from "@/lib/log";
import { providers } from "@/lib/providers";
import { recordAnswer, type TokenCounts } from "@/lib/record-answer";
import { unlockKey } from "@/lib/saved-keys";
import { currentUser } from "@/lib/supabase/server";
import { chatInput } from "@/lib/validation";

export const maxDuration = 300; // seconds: the most Vercel's free plan allows. The time limits below stay under it.

// Older messages sent along so the model remembers the chat. Even, so it always starts with a question.
// shortcut: long chats forget their beginning, summarize the older part when that starts to hurt
const REMEMBERED_MESSAGES = 40;

const refuse = (status: number, message: string) => new Response(message, { status });

// The browser sends only the new message. Everything else comes from the database, so history can't be faked.
export async function POST(request: Request) {
  const input = chatInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return refuse(400, input.error.issues[0].message);
  const { chatId, keyId, model, text } = input.data;

  const user = await currentUser();
  if (!user) return refuse(401, "You're signed out. Refresh the page to sign in again.");
  const { supabase, claims } = user;
  // We save at the end, maybe minutes from now, when login cookies can't be changed anymore.
  // So a login that's about to expire is renewed first.
  if (claims.exp * 1000 - Date.now() < 400_000) await supabase.auth.refreshSession();

  const saved = await unlockKey(supabase, keyId);
  if (!saved.ok) return refuse(400, saved.message);

  // RLS only finds the user's own chats. A new chat simply isn't there yet.
  const [chat, history] = await Promise.all([
    supabase.from("chats").select("id").eq("id", chatId).maybeSingle(),
    supabase
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("id", { ascending: false })
      .limit(REMEMBERED_MESSAGES),
  ]);
  const loadError = chat.error ?? history.error;
  if (loadError) {
    logDbError("chat: load", loadError);
    return refuse(500, "Couldn't load this chat. Please try again.");
  }

  let errorCode: number | null = null;
  const explain = (error: unknown) => {
    const problem = explainAiError(error, saved.baseUrl ? "The server" : providers[saved.provider], saved.key);
    errorCode = problem.code;
    return problem.message;
  };

  const save = async (call: CallStats, answer: string) => {
    const workspace_id = saved.workspaceId;
    const { data: logged, error: logError } = await supabase
      .from("model_calls")
      .insert({ ...call, workspace_id, provider: saved.provider, error_code: errorCode })
      .select("id")
      .single();
    if (logError) logDbError("chat: log call", logError);
    if (!answer) return; // nothing to keep: the browser puts the question back into the text box

    const lastUsed = { api_key_id: keyId, model, updated_at: new Date().toISOString() };
    const { error: chatError } = chat.data
      ? await supabase.from("chats").update(lastUsed).eq("id", chatId)
      : await supabase.from("chats").insert({ id: chatId, workspace_id, title: text.split("\n")[0].slice(0, 60), ...lastUsed });
    const { error } = chatError
      ? { error: chatError }
      : await supabase.from("messages").insert([
          { chat_id: chatId, workspace_id, role: "user", content: text },
          { chat_id: chatId, workspace_id, role: "assistant", content: answer.slice(0, 200_000), model_call_id: logged?.id },
        ]);
    if (error) {
      logDbError("chat: save", error);
      return "This answer couldn't be saved and will be gone when you leave the page. Copy it if you need it.";
    }
  };

  const result = streamText({
    model: languageModel(saved.provider, saved.key, saved.baseUrl, model),
    messages: [...history.data!.reverse(), { role: "user", content: text }],
    abortSignal: request.signal, // pressing Stop also stops the provider, so the user doesn't pay for the rest
    timeout: { totalMs: 280_000, firstChunkMs: 120_000, chunkMs: 60_000 },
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
  const recorded = recordAnswer(pieces, { model, wasStopped: () => request.signal.aborted, explain, save });

  return createUIMessageStreamResponse({
    stream: ReadableStream.from(recorded) as globalThis.ReadableStream<UIMessageChunk>,
    // A second reader runs to the end even if the browser is gone, and after() keeps the server awake for it.
    // That way a stopped or abandoned answer is still saved.
    consumeSseStream: ({ stream }) => after(consumeStream({ stream })),
  });
}
