import type { Provider } from "./providers";

// Where each provider's API lives. Custom servers bring their own address.
export function apiAddress(provider: Provider, baseUrl: string | null) {
  return {
    google: "https://generativelanguage.googleapis.com/v1beta",
    openai: "https://api.openai.com/v1",
    anthropic: "https://api.anthropic.com/v1",
    "openai-compatible": baseUrl,
  }[provider];
}

// Keys travel in headers, never in the URL, because URLs end up in logs.
export function keyHeaders(provider: Provider, key: string): Record<string, string> {
  if (provider === "google") return { "x-goog-api-key": key };
  if (provider === "anthropic") return { "x-api-key": key, "anthropic-version": "2023-06-01" };
  return { authorization: `Bearer ${key}` };
}
