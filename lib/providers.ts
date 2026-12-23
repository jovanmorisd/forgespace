// The AI providers a user can connect. Safe to import anywhere, browser included: there are no secrets here.
export const providers = {
  google: "Google Gemini",
  openai: "OpenAI",
  anthropic: "Anthropic",
  "openai-compatible": "OpenAI-compatible server",
} as const;

export type Provider = keyof typeof providers;
