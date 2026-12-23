import { z } from "zod";

// Rules for anything a user types. The database has matching limits as a second line of defense.
export const projectInput = z.object({
  name: z
    .string("Give your project a name.")
    .trim()
    .min(1, "Give your project a name.")
    .max(100, "Project names can be at most 100 characters."),
  description: z.string().trim().max(2000, "Descriptions can be at most 2000 characters.").default(""),
});

export const projectId = z.uuid("That project doesn't exist.");

const apiKey = z
  .string("Paste your API key.")
  .trim()
  .min(1, "Paste your API key.")
  .max(1000, "That's too long to be an API key.")
  .regex(/^[!-~]+$/, "API keys have no spaces or special characters. Copy it again.");

const exampleAddress = "Enter the server's full address, like https://api.groq.com/openai/v1";
const baseUrl = z
  .string(exampleAddress)
  .trim()
  .pipe(z.url({ protocol: /^https?$/, normalize: true, error: exampleAddress }).max(300, "That address is too long."))
  // The address is stored and shown unencrypted, so nothing secret may hide in it.
  .refine((url) => !/[?#@]/.test(url), "Enter only the address, without ?, # or @. Your key goes in the key field.")
  .transform((url) => url.replace(/\/+$/, ""));

// Only a custom server has an address. For the others we ignore whatever was sent: their addresses are fixed.
export const keyInput = z.discriminatedUnion(
  "provider",
  [
    z.object({
      provider: z.enum(["google", "openai", "anthropic"]),
      key: apiKey,
      baseUrl: z.unknown().transform(() => null),
    }),
    z.object({ provider: z.literal("openai-compatible"), key: apiKey, baseUrl }),
  ],
  "Choose a provider.",
);

export const keyId = z.uuid("Choose a key first.");

export const chatId = z.uuid("That chat doesn't exist.");

const model = z
  .string("Choose a model first.")
  .trim()
  .min(1, "Choose a model first.")
  .max(200, "That model name is too long.")
  .regex(/^[!-~]+$/, "Model names have no spaces. Choose one from the list.");

export const planId = z.coerce.number("That plan doesn't exist.").int().positive();

export const planInput = z.object({
  projectId,
  keyId,
  model,
  notes: z.string().trim().max(2000, "That's too long. The limit is 2000 characters.").default(""),
});

export const taskStatus = z.enum(["todo", "doing", "done"]);
export type TaskStatus = z.infer<typeof taskStatus>;

export const taskMove = z.object({ id: z.int().positive(), status: taskStatus });

export const chatInput = z.object({
  chatId,
  keyId,
  model,
  text: z.string("Write a message first.").trim().min(1, "Write a message first.").max(32_000, "That message is too long. The limit is 32,000 characters."),
});

export const deleteConfirmation = z.literal("DELETE", 'Type DELETE in capital letters to confirm.');
