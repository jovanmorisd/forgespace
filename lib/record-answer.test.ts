import type { UIMessageChunk } from "ai";
import { describe, expect, it, vi } from "vitest";
import type { CallStats } from "./call-stats";
import { recordAnswer } from "./record-answer";

const words = (...deltas: string[]): UIMessageChunk[] => deltas.map((delta) => ({ type: "text-delta", id: "1", delta }));
const finish: UIMessageChunk = { type: "finish", messageMetadata: { input_tokens: 5, output_tokens: 7 } };

type Options = { stopped?: boolean; problem?: string; breaks?: boolean };

async function run(chunks: UIMessageChunk[], { stopped = false, problem, breaks }: Options = {}) {
  async function* model() {
    yield* chunks;
    if (breaks) throw new Error("socket hang up");
  }
  const save = vi.fn<(call: CallStats, text: string) => Promise<string | undefined>>(async () => problem);
  const sent: UIMessageChunk[] = [];
  for await (const chunk of recordAnswer(model(), { model: "m", wasStopped: () => stopped, explain: () => "It broke off", save })) {
    sent.push(chunk);
  }
  expect(save).toHaveBeenCalledTimes(1);
  const [call, text] = save.mock.calls[0];
  const errors = sent.flatMap((chunk) => (chunk.type === "error" ? [chunk.errorText] : []));
  return { call, text, sent, errors };
}

describe("recordAnswer", () => {
  it("passes the answer on, saves it once and reports tokens and time", async () => {
    const { call, text, sent, errors } = await run([...words("Hello", " world"), finish]);
    expect(text).toBe("Hello world");
    expect(call).toMatchObject({ model: "m", status: "ok", input_tokens: 5, output_tokens: 7 });
    expect(call.first_token_ms).toBeGreaterThanOrEqual(0);
    expect(sent.map((chunk) => chunk.type)).toEqual(["text-delta", "text-delta", "finish"]);
    expect(sent.at(-1)).toEqual({ type: "finish", messageMetadata: call });
    expect(errors).toEqual([]);
  });

  it("keeps the part that was written when the user presses Stop", async () => {
    const { call, text, errors } = await run([...words("Half an ans"), { type: "abort" }], { stopped: true });
    expect(call).toMatchObject({ status: "stopped", input_tokens: null, output_tokens: null });
    expect(text).toBe("Half an ans");
    expect(errors).toEqual([]);
  });

  it("doesn't call it 'stopped' when it was our own time limit", async () => {
    const { call, errors } = await run([{ type: "abort" }]);
    expect(call).toMatchObject({ status: "failed", first_token_ms: null });
    expect(errors[0]).toContain("took too long");
  });

  it("still logs and saves when the connection breaks in the middle", async () => {
    const { call, text, errors } = await run(words("Half an ans"), { breaks: true });
    expect(call.status).toBe("failed");
    expect(text).toBe("Half an ans");
    expect(errors).toEqual(["It broke off"]);
  });

  it("doesn't blame the connection when the user pressed Stop", async () => {
    const { call, errors } = await run(words("Half"), { breaks: true, stopped: true });
    expect(call.status).toBe("stopped");
    expect(errors).toEqual([]);
  });

  it("logs a failed call and passes the message on", async () => {
    const { call, text, errors } = await run([{ type: "error", errorText: "No credit" }, finish]);
    expect(call.status).toBe("failed");
    expect(text).toBe("");
    expect(errors).toEqual(["No credit"]);
  });

  it("says so when the model sends nothing", async () => {
    const { call, errors } = await run([...words("  \n"), finish]);
    expect(call.status).toBe("ok"); // it did cost tokens
    expect(errors[0]).toContain("empty answer");
  });

  it("tells the user when the answer couldn't be saved", async () => {
    const { errors } = await run([...words("Hi"), finish], { problem: "Not saved" });
    expect(errors).toEqual(["Not saved"]);
  });
});
