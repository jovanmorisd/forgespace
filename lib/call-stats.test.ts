import { expect, it } from "vitest";
import { describeCall, tokensPerSecond, type CallStats } from "./call-stats";

const call: CallStats = { model: "gemini-flash", status: "ok", input_tokens: 12, output_tokens: 340, first_token_ms: 400, total_ms: 2100 };

it("describes a call in one line", () => {
  expect(describeCall(call)).toBe("gemini-flash · 12 tokens in · 340 out · 2.1 s · 162 tokens/s");
});

it("leaves out what the provider didn't report", () => {
  expect(describeCall({ ...call, status: "stopped", input_tokens: null, output_tokens: null })).toBe("gemini-flash · stopped · 2.1 s");
});

it("never divides by zero, and shows slow models precisely", () => {
  expect(tokensPerSecond({ output_tokens: 10, total_ms: 0 })).toBeNull();
  expect(tokensPerSecond({ output_tokens: 0, total_ms: 1000 })).toBeNull();
  expect(tokensPerSecond({ output_tokens: 17, total_ms: 5000 })).toBe("3.4");
});
