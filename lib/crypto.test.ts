import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt } from "./crypto";

const key = "sk-test-1234567890abcdef";
const context = ["workspace-1", "openai-compatible", "https://api.groq.com/openai/v1"];

beforeEach(() => {
  vi.stubEnv("KEY_ENCRYPTION_SECRET", randomBytes(32).toString("base64"));
});

describe("encrypt and decrypt", () => {
  it("gives the original key back", () => {
    expect(decrypt(encrypt(key, context), context)).toBe(key);
  });

  it("never contains the key, and looks different every time", () => {
    const first = encrypt(key, context);
    expect(Buffer.from(first, "base64").toString("latin1")).not.toContain(key);
    expect(encrypt(key, context)).not.toBe(first);
  });

  it("refuses a key copied into another workspace, provider or server address", () => {
    const encrypted = encrypt(key, context);
    expect(() => decrypt(encrypted, ["workspace-2", context[1], context[2]])).toThrow();
    expect(() => decrypt(encrypted, [context[0], "openai", null])).toThrow();
    expect(() => decrypt(encrypted, [context[0], context[1], "https://attacker.invalid/v1"])).toThrow();
  });

  it("refuses text that was changed, cut short or never encrypted by us", () => {
    const bytes = Buffer.from(encrypt(key, context), "base64");
    for (const position of [0, 12, 28, bytes.length - 1]) {
      const changed = Buffer.from(bytes);
      changed[position] ^= 1;
      expect(() => decrypt(changed.toString("base64"), context)).toThrow();
    }
    expect(() => decrypt(bytes.subarray(0, 20).toString("base64"), context)).toThrow();
    expect(() => decrypt("", context)).toThrow();
    expect(() => decrypt("isolation-test", context)).toThrow();
  });

  it("refuses to unlock with a different master secret", () => {
    const encrypted = encrypt(key, context);
    vi.stubEnv("KEY_ENCRYPTION_SECRET", randomBytes(32).toString("base64"));
    expect(() => decrypt(encrypted, context)).toThrow();
  });

  it("refuses to work with a missing or weak master secret", () => {
    for (const secret of ["", "password123", randomBytes(16).toString("base64")]) {
      vi.stubEnv("KEY_ENCRYPTION_SECRET", secret);
      expect(() => encrypt(key, context)).toThrow("KEY_ENCRYPTION_SECRET");
    }
  });
});
