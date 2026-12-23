import { beforeEach, describe, expect, it, vi } from "vitest";
import { guardedFetch } from "./guarded-fetch";
import { listModels, modelNames } from "./list-models";

vi.mock("./guarded-fetch", () => ({ guardedFetch: vi.fn() }));
const fetchMock = vi.mocked(guardedFetch);
beforeEach(() => {
  fetchMock.mockReset();
});

describe("modelNames", () => {
  it("reads Google's list, keeps only models that can chat and shortens their names", () => {
    const answer = {
      models: [
        { name: "models/gemini-pro", supportedGenerationMethods: ["generateContent", "countTokens"] },
        { name: "models/gemini-embedding", supportedGenerationMethods: ["embedContent"] },
        { name: "models/gemini-flash-image", supportedGenerationMethods: ["generateContent"] },
        { name: "models/mystery" },
      ],
    };
    expect(modelNames("google", answer, "chat")).toEqual(["gemini-pro"]);
    expect(modelNames("google", answer, "embedding")).toEqual(["gemini-embedding"]);
  });

  it("reads everyone else's list, sorted, without repeats or models that don't chat", () => {
    const ids = ["llama-b:free", "gpt-a", "gpt-a", "text-embedding-3", "whisper-1", "tts-1", "omni-moderation-latest", "gpt-image-1"];
    expect(modelNames("openai-compatible", { data: ids.map((id) => ({ id, extra: 1 })) }, "chat")).toEqual(["gpt-a", "llama-b:free"]);
  });

  it("finds embedding models by their name", () => {
    const ids = ["gpt-a", "text-embedding-3", "BAAI/bge-m3", "nomic-embed-text", "intfloat/e5-large", "all-minilm", "whisper-1", "mixtral-8x7b-e50"];
    expect(modelNames("openai", { data: ids.map((id) => ({ id })) }, "embedding")).toEqual([
      "BAAI/bge-m3", "all-minilm", "intfloat/e5-large", "nomic-embed-text", "text-embedding-3",
    ]);
  });

  it("refuses an answer that isn't a model list", () => {
    for (const answer of [null, "hello", {}, { data: "x" }, { data: [{ name: "no id" }] }]) {
      expect(() => modelNames("openai", answer, "chat")).toThrow();
    }
  });
});

describe("listModels", () => {
  it("asks for one big page and keeps the key out of the address", async () => {
    fetchMock.mockImplementation(async () => Response.json({ data: [], models: [] }));
    await listModels("google", "secret", null, "chat");
    await listModels("anthropic", "secret", null, "chat");
    await listModels("openai-compatible", "secret", "https://api.groq.com/openai/v1", "chat");
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
      "https://api.anthropic.com/v1/models?limit=1000",
      "https://api.groq.com/openai/v1/models",
    ]);
  });

  it("reports a refused key as a problem, not as an empty list", async () => {
    fetchMock.mockResolvedValue(Response.json({ data: [] }, { status: 401 }));
    await expect(listModels("openai", "wrong", null, "chat")).rejects.toThrow("401");
  });
});
