import { beforeEach, describe, expect, it, vi } from "vitest";
import { guardedFetch } from "./guarded-fetch";
import { chatModels, listModels } from "./list-models";

vi.mock("./guarded-fetch", () => ({ guardedFetch: vi.fn() }));
const fetchMock = vi.mocked(guardedFetch);
beforeEach(() => {
  fetchMock.mockReset();
});

describe("chatModels", () => {
  it("reads Google's list, keeps only models that can chat and shortens their names", () => {
    const answer = {
      models: [
        { name: "models/gemini-pro", supportedGenerationMethods: ["generateContent", "countTokens"] },
        { name: "models/gemini-embedding", supportedGenerationMethods: ["embedContent"] },
        { name: "models/gemini-flash-image", supportedGenerationMethods: ["generateContent"] },
        { name: "models/mystery" },
      ],
    };
    expect(chatModels("google", answer)).toEqual(["gemini-pro"]);
  });

  it("reads everyone else's list, sorted, without repeats or models that don't chat", () => {
    const ids = ["llama-b:free", "gpt-a", "gpt-a", "text-embedding-3", "whisper-1", "tts-1", "omni-moderation-latest", "gpt-image-1"];
    expect(chatModels("openai-compatible", { data: ids.map((id) => ({ id, extra: 1 })) })).toEqual(["gpt-a", "llama-b:free"]);
  });

  it("refuses an answer that isn't a model list", () => {
    for (const answer of [null, "hello", {}, { data: "x" }, { data: [{ name: "no id" }] }]) {
      expect(() => chatModels("openai", answer)).toThrow();
    }
  });
});

describe("listModels", () => {
  it("asks for one big page and keeps the key out of the address", async () => {
    fetchMock.mockImplementation(async () => Response.json({ data: [], models: [] }));
    await listModels("google", "secret", null);
    await listModels("anthropic", "secret", null);
    await listModels("openai-compatible", "secret", "https://api.groq.com/openai/v1");
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
      "https://api.anthropic.com/v1/models?limit=1000",
      "https://api.groq.com/openai/v1/models",
    ]);
  });

  it("reports a refused key as a problem, not as an empty list", async () => {
    fetchMock.mockResolvedValue(Response.json({ data: [] }, { status: 401 }));
    await expect(listModels("openai", "wrong", null)).rejects.toThrow("401");
  });
});
