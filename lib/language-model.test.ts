import { streamText } from "ai";
import { beforeEach, expect, it, vi } from "vitest";
import { guardedFetch } from "./guarded-fetch";
import { languageModel } from "./language-model";
import type { Provider } from "./providers";

vi.mock("./guarded-fetch", () => ({ guardedFetch: vi.fn() }));
const fetchMock = vi.mocked(guardedFetch);
beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json({ error: { message: "no" } }, { status: 401 }));
});

it.each<[Provider, string | null, string, string, string]>([
  ["google", null, "https://generativelanguage.googleapis.com/", "x-goog-api-key", "secret"],
  ["openai", null, "https://api.openai.com/", "authorization", "Bearer secret"],
  ["anthropic", null, "https://api.anthropic.com/", "x-api-key", "secret"],
  ["openai-compatible", "https://api.groq.com/openai/v1", "https://api.groq.com/openai/v1/chat/completions", "authorization", "Bearer secret"],
])("%s: one guarded request, to the right company, with the key only in a header", async (provider, baseUrl, address, header, value) => {
  const result = streamText({
    model: languageModel(provider, "secret", baseUrl, "some-model"),
    prompt: "hi",
    maxRetries: 0,
    providerOptions: { openai: { store: false } },
    onError: () => {},
  });
  await result.consumeStream();

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  expect(String(url).startsWith(address)).toBe(true);
  expect(String(url)).not.toContain("secret");
  expect(new Headers(init?.headers).get(header)).toBe(value);
  expect(String(init?.body)).not.toContain("secret");
  if (provider === "openai") expect(JSON.parse(String(init?.body)).store).toBe(false);
});
