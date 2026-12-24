import { describe, expect, it } from "vitest";
import { explainAuthError, hasFreshEmailLink, nameOf } from "./accounts";

describe("explainAuthError", () => {
  it.each([
    ["invalid_credentials", "Wrong email or password"],
    ["email_not_confirmed", "confirm your email"],
    ["over_request_rate_limit", "Too many tries"],
    ["over_email_send_rate_limit", "can't send more emails"],
    ["email_provider_disabled", "use Google"],
    ["something_new", "Something went wrong"],
    [undefined, "Something went wrong"],
  ])("explains %s", (code, words) => {
    expect(explainAuthError(code)).toContain(words);
  });
});

describe("hasFreshEmailLink", () => {
  const now = Date.UTC(2026, 11, 24, 12);
  const minutesAgo = (minutes: number) => now / 1000 - minutes * 60;

  it("accepts a link that was used less than an hour ago", () => {
    expect(hasFreshEmailLink([{ method: "otp", timestamp: minutesAgo(5) }], now)).toBe(true);
    expect(hasFreshEmailLink([{ method: "recovery", timestamp: minutesAgo(59) }], now)).toBe(true);
  });

  it("refuses old links, and every other way of signing in", () => {
    expect(hasFreshEmailLink([{ method: "otp", timestamp: minutesAgo(61) }], now)).toBe(false);
    expect(hasFreshEmailLink([{ method: "password", timestamp: minutesAgo(1) }], now)).toBe(false);
    expect(hasFreshEmailLink([{ method: "oauth", timestamp: minutesAgo(1) }], now)).toBe(false);
    for (const amr of [undefined, null, [], ["otp"], "otp", [{ method: "otp" }]]) expect(hasFreshEmailLink(amr, now)).toBe(false);
  });
});

describe("nameOf", () => {
  it("prefers the name someone typed over the one from Google", () => {
    expect(nameOf({ user_metadata: { full_name: "Google Name", display_name: "Asha" } })).toBe("Asha");
    expect(nameOf({ user_metadata: { full_name: "Google Name" } })).toBe("Google Name");
  });

  it("ignores everything that isn't a name", () => {
    expect(nameOf({})).toBeUndefined();
    expect(nameOf({ user_metadata: { display_name: { not: "text" }, full_name: "  " } })).toBeUndefined();
  });
});
