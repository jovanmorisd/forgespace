import type { UIMessageChunk } from "ai";
import type { CallStats } from "./call-stats";

export type TokenCounts = Pick<CallStats, "input_tokens" | "output_tokens">;

// Sits between the model and the browser: passes every piece on, notes the text and the time, and saves at the end.
// Whatever happens to the stream, the part after the loop always runs, so every call is logged.
export async function* recordAnswer(
  pieces: AsyncIterable<UIMessageChunk>,
  {
    model,
    wasStopped,
    explain,
    save,
  }: {
    model: string;
    wasStopped: () => boolean;
    explain: (error: unknown) => string;
    save: (call: CallStats, text: string) => Promise<string | undefined>; // returns a message if saving failed
  },
): AsyncGenerator<UIMessageChunk> {
  const startedAt = Date.now();
  let status: CallStats["status"] = "ok";
  let firstTokenMs: number | null = null;
  let tokens: TokenCounts = { input_tokens: null, output_tokens: null };
  let text = "";

  try {
    for await (const piece of pieces) {
      if (piece.type === "finish") {
        tokens = (piece.messageMetadata as TokenCounts | undefined) ?? tokens;
        continue; // sent on below, once we also know the time
      }
      if (piece.type === "abort") {
        status = wasStopped() ? "stopped" : "failed";
        if (status === "failed") yield { type: "error", errorText: "This took too long, so we stopped waiting. Please try again." };
        continue;
      }
      if (piece.type === "error") status = "failed";
      if (piece.type === "text-delta") {
        firstTokenMs ??= Date.now() - startedAt;
        text += piece.delta;
      }
      yield piece;
    }
  } catch (error) {
    // The connection to the provider broke in the middle of the answer.
    status = wasStopped() ? "stopped" : "failed";
    if (status === "failed") yield { type: "error", errorText: explain(error) };
  }

  text = text.trim();
  const call: CallStats = { model, status, ...tokens, first_token_ms: firstTokenMs, total_ms: Date.now() - startedAt };
  const problem = await save(call, text);
  yield { type: "finish", messageMetadata: call };
  if (problem) yield { type: "error", errorText: problem };
  else if (status === "ok" && !text) {
    yield { type: "error", errorText: "The model sent an empty answer. Try again or choose another model." };
  }
}
