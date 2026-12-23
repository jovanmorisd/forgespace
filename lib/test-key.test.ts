import { beforeEach, describe, expect, it, vi } from "vitest";
import { BlockedAddressError, guardedFetch } from "./guarded-fetch";
import type { Provider } from "./providers";
import { testKey } from "./test-key";

vi.mock("./guarded-fetch", async (original) => ({ ...(await original<object>()), guardedFetch: vi.fn() }));
const fetchMock = vi.mocked(guardedFetch);

const secret = "sk-very-secret-1234";
const groq = "https://api.groq.com/openai/v1";
const answer = (status: number, type = "application/json") =>
  new Response(status === 200 ? "{}" : null, { status, headers: { "content-type": type } });

beforeEach(() => {
  fetchMock.mockReset();
});

describe("where the key is sent", () => {
  it.each<[Provider, string | null, string, string, string]>([
    ["google", null, "https://generativelanguage.googleapis.com/v1beta/models", "x-goog-api-key", secret],
    ["openai", null, "https://api.openai.com/v1/models", "authorization", `Bearer ${secret}`],
    ["anthropic", null, "https://api.anthropic.com/v1/models", "x-api-key", secret],
    ["openai-compatible", groq, `${groq}/models`, "authorization", `Bearer ${secret}`],
  ])("%s", async (provider, baseUrl, url, header, value) => {
    fetchMock.mockResolvedValue(answer(401));
    await testKey(provider, secret, baseUrl);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(url); // the key is never part of the URL
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get(header)).toBe(value);
  });
});

describe("what the user is told", () => {
  it("a working key", async () => {
    fetchMock.mockResolvedValue(answer(200));
    expect(await testKey("openai", secret, null)).toEqual({ ok: true, message: "OpenAI accepted this key." });
  });

  it.each([
    ["google", 400], // Gemini answers a wrong key with 400, the others with 401
    ["openai", 401],
    ["anthropic", 401],
    ["openai", 403],
  ] as const)("a refused key: %s %i", async (provider, status) => {
    fetchMock.mockResolvedValue(answer(status));
    const result = await testKey(provider, secret, null);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("didn't accept this key");
  });

  it.each([
    [429, "too many requests"],
    [500, "having problems"],
    [503, "having problems"],
  ])("a provider that can't answer right now: %i", async (status, message) => {
    fetchMock.mockResolvedValue(answer(status));
    const result = await testKey("openai", secret, null);
    expect(result.ok).toBe(false);
    expect(result.message).toContain(message);
  });

  it.each([
    ["a web page that says 200 OK", answer(200, "text/html; charset=utf-8")],
    ["a page that doesn't exist", answer(404)],
    ["a redirect", answer(302)],
  ])("a wrong server address: %s", async (_what, response) => {
    fetchMock.mockResolvedValue(response);
    const result = await testKey("openai-compatible", secret, "https://openrouter.ai");
    expect(result.ok).toBe(false);
    expect(result.message).toContain("Check the address");
  });

  it("a server that checks keys", async () => {
    fetchMock.mockResolvedValueOnce(answer(200)).mockResolvedValueOnce(answer(401));
    expect(await testKey("openai-compatible", secret, groq)).toEqual({ ok: true, message: "The server accepted this key." });
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).has("authorization")).toBe(false);
  });

  it("a server that lets anyone list models: never claims the key works", async () => {
    fetchMock.mockImplementation(async () => answer(200));
    const result = await testKey("openai-compatible", secret, "https://openrouter.ai/api/v1");
    expect(result.ok).toBe(true);
    expect(result.message).toContain("without checking keys");
  });

  it("an address the guard blocks", async () => {
    fetchMock.mockRejectedValue(new BlockedAddressError());
    const result = await testKey("openai-compatible", secret, "https://localhost:3001/v1");
    expect(result).toEqual({ ok: false, message: new BlockedAddressError().message });
  });

  it("a server that is off, without repeating the technical error (it could contain the key)", async () => {
    fetchMock.mockRejectedValue(new Error(`Bearer ${secret} is an invalid header value`));
    const result = await testKey("openai-compatible", secret, groq);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("Couldn't reach");
    expect(result.message).not.toContain(secret);
  });
});

it("never downloads what the server sends", async () => {
  const cancel = vi.fn();
  fetchMock.mockResolvedValue(
    new Response(new ReadableStream({ cancel }), { headers: { "content-type": "application/json" } }),
  );
  await testKey("openai", secret, null);
  expect(cancel).toHaveBeenCalledTimes(1);
});
