import "server-only";
import { APICallError } from "ai";
import { BlockedAddressError } from "./guarded-fetch";

// Turns any problem during an AI call into something the user can act on. `code` is the provider's HTTP status.
export function explainAiError(error: unknown, name: string, key: string): { message: string; code: number | null } {
  if (error instanceof BlockedAddressError) return { message: error.message, code: null };

  const code = APICallError.isInstance(error) ? error.statusCode : undefined;
  // Node's network errors have a code like ENOTFOUND (no such address) or ECONNREFUSED (nothing is listening).
  const neverConnected = !code && error instanceof Error && (APICallError.isInstance(error) || "code" in error);
  if (neverConnected) return { message: `${name} can't be reached. Check that it's online and try again.`, code: null };
  // It started well ("200 OK") and then the connection broke.
  if (!code || code < 400) return { message: "The answer broke off. Please try again.", code: null };

  // The provider's own words often say exactly what's wrong. Some repeat the key, so take that out first.
  const words = (error as Error).message.replaceAll(key, "…").replace(/\s+/g, " ").trim().slice(0, 300);
  const said = words ? ` ${name} says: "${words}"` : "";

  if (code === 401 || code === 403) return { message: `${name} didn't accept your key (error ${code}). Test it on the AI keys page.`, code };
  if (code === 402) return { message: `Your account has no credit left for this model.${said}`, code };
  if (code === 404) return { message: `This model isn't available with your key. Choose another one.${said}`, code };
  if (code === 429) return { message: `Too many requests, or your plan's limit is used up. Wait a bit or choose another model.${said}`, code };
  if (code >= 500) return { message: `${name} is having problems right now (error ${code}). Try again in a few minutes.`, code };
  return { message: `${name} couldn't answer this (error ${code}).${said}`, code };
}
