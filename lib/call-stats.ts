// What we remember about one AI call. The names match the model_calls table.
export type CallStats = {
  model: string;
  status: "ok" | "stopped" | "failed";
  input_tokens: number | null; // null: the provider didn't say
  output_tokens: number | null;
  first_token_ms: number | null;
  total_ms: number;
};

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

// Speed over the whole call, waiting included. Null when we can't know it.
export function tokensPerSecond({ output_tokens, total_ms }: Pick<CallStats, "output_tokens" | "total_ms">) {
  if (!output_tokens || !total_ms) return null;
  const speed = output_tokens / (total_ms / 1000);
  return speed < 10 ? speed.toFixed(1) : speed.toFixed(0);
}

// One line below an answer, like "gemini-flash · 12 tokens in · 340 out · 2.1 s · 162 tokens/s".
export function describeCall(call: CallStats) {
  const speed = tokensPerSecond(call);
  return [
    call.model,
    call.status === "stopped" && "stopped",
    call.status === "failed" && "broke off",
    call.input_tokens !== null && `${call.input_tokens} tokens in`,
    call.output_tokens !== null && `${call.output_tokens} out`,
    seconds(call.total_ms),
    speed && `${speed} tokens/s`,
  ]
    .filter(Boolean)
    .join(" · ");
}
