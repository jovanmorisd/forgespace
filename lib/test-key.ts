import "server-only";
import type { ActionResult } from "./action-result";
import { BlockedAddressError, guardedFetch } from "./guarded-fetch";
import { providers, type Provider } from "./providers";

// Keys travel in headers, never in the URL, because URLs end up in logs.
function keyHeaders(provider: Provider, key: string): Record<string, string> {
  if (provider === "google") return { "x-goog-api-key": key };
  if (provider === "anthropic") return { "x-api-key": key, "anthropic-version": "2023-06-01" };
  return { authorization: `Bearer ${key}` };
}

async function ask(url: string, headers?: Record<string, string>) {
  const response = await guardedFetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  await response.body?.cancel(); // the status is enough: never download whatever a stranger's server sends
  const isJson = response.headers.get("content-type")?.includes("json");
  return { status: response.status, listedModels: response.ok && isJson };
}

// Asks the provider for its list of models. That's free everywhere, so testing a key never costs the user anything.
export async function testKey(provider: Provider, key: string, baseUrl: string | null): Promise<ActionResult> {
  const name = baseUrl ? "The server" : providers[provider];
  const api = {
    google: "https://generativelanguage.googleapis.com/v1beta",
    openai: "https://api.openai.com/v1",
    anthropic: "https://api.anthropic.com/v1",
    "openai-compatible": baseUrl,
  }[provider];

  try {
    const { status, listedModels } = await ask(`${api}/models`, keyHeaders(provider, key));

    if (listedModels) {
      // Some servers (OpenRouter, Ollama) list models for anyone, so even a wrong key looks fine. Asking again
      // without a key shows whether this one was really checked.
      if (baseUrl && (await ask(`${api}/models`)).listedModels) {
        return {
          ok: true,
          message: "Connected. This server lists its models without checking keys, so this doesn't prove the key itself is right.",
        };
      }
      return { ok: true, message: `${name} accepted this key.` };
    }

    if ([400, 401, 403].includes(status)) {
      return failed(
        `${name} didn't accept this key (error ${status}). Check that you copied all of it, and that it's active and allowed to list models.`,
      );
    }
    if (status === 429) return failed(`${name} is getting too many requests. Wait a minute and try again.`);
    if (baseUrl && status < 500) {
      return failed("No OpenAI-compatible API answered there. Check the address: it usually ends in /v1.");
    }
    return failed(`${name} is having problems right now (error ${status}). Try again in a few minutes.`);
  } catch (error) {
    // Don't show or log the technical error: some of them repeat the request, key included.
    if (error instanceof BlockedAddressError) return failed(error.message);
    return failed(
      baseUrl
        ? `Couldn't reach ${baseUrl}. Check the address, and that the server is running.`
        : `Couldn't reach ${name}. Try again in a minute.`,
    );
  }
}

const failed = (message: string): ActionResult => ({ ok: false, message });
