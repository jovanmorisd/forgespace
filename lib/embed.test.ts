import { beforeEach, expect, it, vi } from "vitest";
import { embedTexts } from "./embed";
import { guardedFetch } from "./guarded-fetch";
import type { Provider } from "./providers";

vi.mock("./guarded-fetch", () => ({ guardedFetch: vi.fn() }));
const fetchMock = vi.mocked(guardedFetch);
const googleAnswer = { embeddings: [{ values: [1, 2] }, { values: [3, 4] }] };
const otherAnswer = { data: [{ index: 0, embedding: [1, 2] }, { index: 1, embedding: [3, 4] }], usage: { prompt_tokens: 7, total_tokens: 7 } };
beforeEach(() => {
  fetchMock.mockReset();
});

type Embedder = Exclude<Provider, "anthropic">;
const ask = (provider: Embedder, baseUrl: string | null, model: string, title: string | undefined = "Manual.pdf") =>
  embedTexts({ provider, key: "secret", baseUrl }, model, ["one", "two"], title);
const sent = () => {
  const [url, init] = fetchMock.mock.calls[0];
  return { url: String(url), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) };
};

it.each<[Embedder, string | null, string, string, string]>([
  ["google", null, "gemini-embedding-2", "https://generativelanguage.googleapis.com/", "x-goog-api-key"],
  ["openai", null, "text-embedding-3-small", "https://api.openai.com/v1/embeddings", "authorization"],
  ["openai-compatible", "https://api.example.com/v1", "some-model", "https://api.example.com/v1/embeddings", "authorization"],
])("%s: one guarded request, to the right company, with the key only in a header", async (provider, baseUrl, model, address, header) => {
  fetchMock.mockResolvedValue(Response.json(provider === "google" ? googleAnswer : otherAnswer));
  const { embeddings, tokens } = await ask(provider, baseUrl, model);

  expect(embeddings).toEqual([[1, 2], [3, 4]]);
  expect(tokens).toBe(provider === "google" ? null : 7); // Google doesn't say
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(sent().url.startsWith(address)).toBe(true);
  expect(sent().headers.get(header)).toContain("secret");
  expect(sent().url + JSON.stringify(sent().body)).not.toContain("secret");
});

it("tells Google's models that these are documents, each in its own way", async () => {
  fetchMock.mockImplementation(async () => Response.json(googleAnswer));
  await ask("google", null, "gemini-embedding-2");
  expect(sent().body.requests[1]).toMatchObject({ content: { parts: [{ text: "title: Manual.pdf | text: two" }] }, outputDimensionality: 768 });
  expect(sent().body.requests[1].taskType).toBeUndefined();

  fetchMock.mockClear();
  await ask("google", null, "gemini-embedding-001");
  expect(sent().body.requests[1]).toMatchObject({ content: { parts: [{ text: "two" }] }, outputDimensionality: 768, taskType: "RETRIEVAL_DOCUMENT" });
});

it("tells Google's models that these are questions, each in its own way", async () => {
  fetchMock.mockImplementation(async () => Response.json(googleAnswer));
  await ask("google", null, "gemini-embedding-2", "");
  expect(sent().body.requests[1]).toMatchObject({ content: { parts: [{ text: "task: question answering | query: two" }] }, outputDimensionality: 768 });

  fetchMock.mockClear();
  await ask("google", null, "gemini-embedding-001", "");
  expect(sent().body.requests[1]).toMatchObject({ content: { parts: [{ text: "two" }] }, taskType: "QUESTION_ANSWERING" });
});

it("asks only models that can do it for fewer numbers", async () => {
  fetchMock.mockImplementation(async () => Response.json(otherAnswer));
  await ask("openai", null, "text-embedding-3-large");
  expect(sent().body.dimensions).toBe(768);
  fetchMock.mockClear();
  await ask("openai", null, "text-embedding-ada-002");
  expect(sent().body.dimensions).toBeUndefined();
});

it("refuses answers that don't fit the question", async () => {
  const answer = (data: unknown) => {
    fetchMock.mockResolvedValue(Response.json({ data }));
    return ask("openai-compatible", "https://api.example.com/v1", "m");
  };
  await expect(answer(otherAnswer.data.slice(1))).rejects.toThrow("Expected 2 embeddings");
  expect((await answer([{ embedding: [] }, { embedding: [] }])).embeddings).toBeUndefined();
  expect((await answer([{ embedding: [1] }, { embedding: Array(4097).fill(1) }])).embeddings).toBeUndefined();
});

it("asks only once, also when the provider says it's too much", async () => {
  fetchMock.mockImplementation(async () => Response.json({ error: { message: "slow down" } }, { status: 429 }));
  await expect(ask("openai", null, "text-embedding-3-small")).rejects.toMatchObject({ statusCode: 429 });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
