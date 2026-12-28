import { describe, expect, it } from "vitest";
import { chatInput, deleteConfirmation, documentInput, emailLink, keyInput, planId, planInput, projectId, projectInput, repoLink, signInInput, signUpInput } from "./validation";

describe("projectInput", () => {
  it("accepts a normal project and trims spaces", () => {
    expect(projectInput.parse({ name: "  My app  ", description: " An idea " })).toEqual({
      name: "My app",
      description: "An idea",
    });
  });

  it("fills in an empty description when none is given", () => {
    expect(projectInput.parse({ name: "My app" })).toEqual({ name: "My app", description: "" });
  });

  it("rejects a missing, blank or too-long name", () => {
    expect(projectInput.safeParse({ name: null }).success).toBe(false);
    expect(projectInput.safeParse({ name: "   " }).success).toBe(false);
    expect(projectInput.safeParse({ name: "x".repeat(101) }).success).toBe(false);
  });

  it("rejects a too-long description", () => {
    expect(projectInput.safeParse({ name: "ok", description: "x".repeat(2001) }).success).toBe(false);
  });

  it("gives a friendly message", () => {
    const result = projectInput.safeParse({ name: "" });
    expect(result.error?.issues[0].message).toBe("Give your project a name.");
  });
});

describe("projectId", () => {
  it("accepts a UUID and rejects anything else", () => {
    expect(projectId.safeParse("6f1c2a3e-1b2c-4d5e-8f90-123456789abc").success).toBe(true);
    expect(projectId.safeParse("1 OR 1=1").success).toBe(false);
  });
});

describe("keyInput", () => {
  const custom = (baseUrl: unknown) => keyInput.safeParse({ provider: "openai-compatible", key: "none", baseUrl });
  const message = (result: { error?: { issues: { message: string }[] } }) => result.error?.issues[0].message;

  it("accepts each known provider, trims the key and ignores any address", () => {
    for (const provider of ["google", "openai", "anthropic"]) {
      expect(keyInput.parse({ provider, key: "  sk-abc \n", baseUrl: "https://attacker.invalid" })).toEqual({
        provider,
        key: "sk-abc",
        baseUrl: null,
      });
      expect(keyInput.safeParse({ provider, key: "sk-abc", baseUrl: null }).success).toBe(true);
    }
  });

  it("tidies up a custom server's address", () => {
    expect(custom("  HTTPS://API.Groq.com/openai/v1/  ").data?.baseUrl).toBe("https://api.groq.com/openai/v1");
    expect(custom("http://localhost:3001/v1").data?.baseUrl).toBe("http://localhost:3001/v1");
    expect(custom("https://0x7f.1/v1").data?.baseUrl).toBe("https://127.0.0.1/v1"); // shown for what it really is
  });

  it("needs a real web address for a custom server", () => {
    for (const address of [null, "", "groq", "api.groq.com/openai/v1", "ftp://example.com", "javascript:alert(1)", "file:///etc/passwd"]) {
      expect(message(custom(address))).toContain("full address");
    }
    expect(custom(`https://example.com/${"x".repeat(300)}`).success).toBe(false);
  });

  it("refuses an address with a password or key hidden in it", () => {
    for (const address of ["https://user:secret@example.com/v1", "https://example.com/v1?key=secret", "https://example.com/v1#secret"]) {
      expect(message(custom(address))).toContain("Your key goes in the key field");
    }
  });

  it("refuses a missing, broken or absurdly long key, and unknown providers", () => {
    for (const key of [null, "", "   ", "sk-abc def", "sk-abc\r\nx-evil: 1", "sk-ключ", "x".repeat(1001)]) {
      expect(keyInput.safeParse({ provider: "openai", key, baseUrl: null }).success).toBe(false);
    }
    expect(message(keyInput.safeParse({ provider: "mystery", key: "sk-abc", baseUrl: null }))).toBe("Choose a provider.");
    expect(message(keyInput.safeParse({ provider: null, key: "sk-abc", baseUrl: null }))).toBe("Choose a provider.");
  });
});

describe("chatInput", () => {
  const id = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
  const good = { chatId: id, keyId: id, model: "meta/llama-3.3:free", text: "  Hello\nthere  " };
  const message = (change: object) => chatInput.safeParse({ ...good, ...change }).error?.issues[0].message;

  it("accepts a normal message, keeps its line breaks and drops anything extra", () => {
    expect(chatInput.parse({ ...good, history: "fake", role: "system" })).toEqual({ ...good, text: "Hello\nthere" });
  });

  it("says what's missing", () => {
    expect(message({ keyId: "" })).toBe("Choose a key first.");
    expect(message({ model: " " })).toBe("Choose a model first.");
    expect(message({ text: " \n " })).toBe("Write a message first.");
    expect(message({ text: "x".repeat(32_001) })).toContain("too long");
    expect(message({ model: "my model" })).toContain("no spaces");
    expect(chatInput.safeParse(null).success).toBe(false);
  });
});

describe("planInput", () => {
  const id = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
  const good = { projectId: id, keyId: id, model: "gemini-flash" };

  it("accepts a request with or without notes", () => {
    expect(planInput.parse({ ...good, workspace_id: "someone else's" })).toEqual({ ...good, notes: "" });
    expect(planInput.parse({ ...good, notes: " Python " })).toEqual({ ...good, notes: "Python" });
  });

  it("says what's missing", () => {
    const message = (change: object) => planInput.safeParse({ ...good, ...change }).error?.issues[0].message;
    expect(message({ projectId: "1" })).toBe("That project doesn't exist.");
    expect(message({ keyId: undefined })).toBe("Choose a key first.");
    expect(message({ model: "" })).toBe("Choose a model first.");
    expect(message({ notes: "x".repeat(2001) })).toContain("too long");
  });
});

describe("planId", () => {
  it("only accepts a whole number above zero", () => {
    expect(planId.parse("12")).toBe(12);
    for (const bad of ["", "0", "-1", "1.5", "1 OR 1=1", ["1", "2"], null]) expect(planId.safeParse(bad).success).toBe(false);
  });
});

describe("documentInput", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const piece = { page: 1, content: "Some text." };
  const good = { projectId: id, keyId: id, model: "embed", name: " Manual.pdf ", pages: 3, pieces: [piece] };

  it("accepts a document and shortens a very long name", () => {
    expect(documentInput.parse(good).name).toBe("Manual.pdf");
    expect(documentInput.parse({ ...good, name: "x".repeat(255) }).name).toHaveLength(200);
  });

  it("refuses anything our own page would never send", () => {
    for (const change of [
      { projectId: "1" }, { keyId: null }, { model: "" }, { name: " " }, { pages: 0 }, { pages: 1.5 }, { pages: 10_001 },
      { pieces: [] }, { pieces: "text" }, { pieces: Array(1001).fill(piece) },
      { pieces: [{ page: 0, content: "x" }] }, { pieces: [{ page: 1, content: "" }] }, { pieces: [{ page: 1, content: "x".repeat(2001) }] },
    ]) {
      expect(documentInput.safeParse({ ...good, ...change }).success).toBe(false);
    }
  });
});

describe("accounts", () => {
  const good = { email: " Name@Example.com ", password: "correct horse" };

  it("tidies up the address, and never touches the password", () => {
    expect(signUpInput.parse({ ...good, password: " spaces count " })).toEqual({ email: "name@example.com", password: " spaces count " });
  });

  it("refuses addresses that aren't one", () => {
    for (const email of [null, "", "name", "name@", "a b@example.com", `${"x".repeat(250)}@example.com`]) {
      expect(signInInput.safeParse({ ...good, email }).success, String(email)).toBe(false);
    }
  });

  it("wants 10 characters for a new password, and at most 72 bytes", () => {
    const isGood = (password: unknown) => signUpInput.safeParse({ ...good, password }).success;
    expect(isGood("x".repeat(9))).toBe(false);
    expect(isGood("x".repeat(10))).toBe(true);
    expect(isGood("x".repeat(72))).toBe(true);
    expect(isGood("x".repeat(73))).toBe(false);
    expect(isGood("😀".repeat(19))).toBe(false);
    expect(isGood(null)).toBe(false);
  });

  it("still lets people in who have an old, short password", () => {
    expect(signInInput.safeParse({ ...good, password: "short" }).success).toBe(true);
    expect(signInInput.safeParse({ ...good, password: "" }).success).toBe(false);
  });

  it("only takes links that look like ours", () => {
    const token_hash = `pkce_${"a1".repeat(28)}`;
    expect(emailLink.safeParse({ token_hash, type: "recovery" }).success).toBe(true);
    for (const change of [{ type: "invite" }, { type: undefined }, { token_hash: "" }, { token_hash: "<script>alert(1)</script>" }, { token_hash: ["a"] }]) {
      expect(emailLink.safeParse({ token_hash, type: "email", ...change }).success).toBe(false);
    }
  });
});

describe("repoLink", () => {
  it("keeps only the owner and the name", () => {
    for (const link of [
      "https://github.com/me/my.app",
      " github.com/me/my.app ",
      "http://www.GitHub.com/me/my.app.git",
      "https://github.com/me/my.app/tree/main/src?tab=readme#top",
    ]) {
      expect(repoLink.parse(link), link).toBe("me/my.app");
    }
  });

  it("refuses everything else", () => {
    for (const link of [
      "", null, "me/my.app", "https://github.com/me", "https://github.com/me/", "https://github.com/me/..", "https://github.com/me/.git",
      "https://gitlab.com/me/app", "https://github.com.evil.example/me/app", "https://evil.example/github.com/me/app", "javascript:alert(1)//github.com/me/app",
      "https://github.com/me/a b",
    ]) {
      expect(repoLink.safeParse(link).success, String(link)).toBe(false);
    }
  });
});

describe("deleteConfirmation", () => {
  it("only accepts DELETE exactly", () => {
    expect(deleteConfirmation.safeParse("DELETE").success).toBe(true);
    expect(deleteConfirmation.safeParse("delete").success).toBe(false);
    expect(deleteConfirmation.safeParse("").success).toBe(false);
  });
});
