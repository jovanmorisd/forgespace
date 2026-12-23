import { APICallError } from "ai";
import { describe, expect, it } from "vitest";
import { explainAiError } from "./explain-ai-error";
import { BlockedAddressError } from "./guarded-fetch";

const key = "sk-very-secret-1234";
const failed = (statusCode?: number, message = "") => new APICallError({ message, statusCode, url: "https://x", requestBodyValues: {} });
const explain = (error: unknown) => explainAiError(error, "OpenAI", key);

describe("explainAiError", () => {
  it.each([
    [401, "didn't accept your key"],
    [402, "no credit left"],
    [403, "didn't accept your key"],
    [404, "Choose another one"],
    [429, "Too many requests"],
    [503, "having problems"],
    [400, "couldn't answer this"],
  ])("explains error %i", (code, words) => {
    const problem = explain(failed(code));
    expect(problem.code).toBe(code);
    expect(problem.message).toContain(words);
  });

  it("adds the provider's own words, shortened, without ever repeating the key", () => {
    const { message } = explain(failed(400, `Bad key ${key}!\n  ${key}  ${"x".repeat(1000)}`));
    expect(message).toContain('OpenAI says: "Bad key …! … xxx');
    expect(message).not.toContain(key);
    expect(message.length).toBeLessThan(400);
  });

  it("tells a server that's off apart from an answer that broke off", () => {
    expect(explain(failed(undefined, "Cannot connect to API")).message).toContain("OpenAI can't be reached");
    expect(explain(Object.assign(new Error("getaddrinfo"), { code: "ENOTFOUND" })).message).toContain("can't be reached");
    expect(explain(new Error(`socket hang up ${key}`)).message).toBe("The answer broke off. Please try again.");
    expect(explain(failed(200, "Failed to process successful response"))).toEqual({ message: "The answer broke off. Please try again.", code: null });
    expect(explain("anything").code).toBeNull();
  });

  it("passes on why an address is blocked", () => {
    expect(explain(new BlockedAddressError()).message).toBe(new BlockedAddressError().message);
  });
});
