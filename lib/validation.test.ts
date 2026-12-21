import { describe, expect, it } from "vitest";
import { deleteConfirmation, projectId, projectInput } from "./validation";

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

describe("deleteConfirmation", () => {
  it("only accepts DELETE exactly", () => {
    expect(deleteConfirmation.safeParse("DELETE").success).toBe(true);
    expect(deleteConfirmation.safeParse("delete").success).toBe(false);
    expect(deleteConfirmation.safeParse("").success).toBe(false);
  });
});
