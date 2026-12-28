import { z } from "zod";
import { SHORTEST_PASSWORD } from "./accounts";
import { MAX_PIECES } from "./split-text";

// Rules for anything a user types. The database has matching limits as a second line of defense.
export const projectInput = z.object({
  name: z
    .string("Give your project a name.")
    .trim()
    .min(1, "Give your project a name.")
    .max(100, "Project names can be at most 100 characters."),
  description: z.string().trim().max(2000, "Descriptions can be at most 2000 characters.").default(""),
});

export const displayName = z
  .string("Type your name.")
  .trim()
  .min(1, "Type your name.")
  .max(60, "Names can be at most 60 characters.");

const exampleEmail = "Enter your email address, like name@example.com.";
export const emailAddress = z.string(exampleEmail).trim().toLowerCase().max(254, exampleEmail).pipe(z.email(exampleEmail));

// Signing in only needs some password: if the rules for new ones change one day, old ones must still work.
export const signInInput = z.object({
  email: emailAddress,
  password: z.string("Enter your password.").min(1, "Enter your password.").max(1000, "That password is too long."),
});

export const newPassword = z
  .string("Choose a password.")
  .min(SHORTEST_PASSWORD, `Choose a password with at least ${SHORTEST_PASSWORD} characters.`)
  // Supabase can't use more than 72 bytes. A letter is one byte, an emoji four.
  .refine((password) => new TextEncoder().encode(password).length <= 72, "That password is too long. The limit is 72 characters.");

export const signUpInput = z.object({ email: emailAddress, password: newPassword });

// What a link in our emails carries: a one-time code, and what it's for.
export const emailLink = z.object({ token_hash: z.string().regex(/^[\w-]{20,200}$/), type: z.enum(["email", "recovery"]) });

export const projectId = z.uuid("That project doesn't exist.");

const exampleRepo = "Paste the link of a GitHub repo, like https://github.com/facebook/react";
// Keeps only "owner/name" of the link, so nothing else that was typed ends up in an address we open.
export const repoLink = z
  .string(exampleRepo)
  .trim()
  .max(1000, exampleRepo)
  .regex(/^(https?:\/\/)?(www\.)?github\.com\/[\w-]{1,100}\/[\w.-]{1,100}([/?#].*)?$/i, exampleRepo)
  .transform((link) => link.replace(/^.*?github\.com\//i, "").split(/[/?#]/).slice(0, 2).join("/").replace(/\.git$/i, ""))
  .refine((repo) => !/\/\.{0,2}$/.test(repo), exampleRepo);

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
  projectId: projectId.optional(), // for a new chat about a project's documents
  keyId,
  model,
  text: z.string("Write a message first.").trim().min(1, "Write a message first.").max(32_000, "That message is too long. The limit is 32,000 characters."),
});

export const documentId = z.uuid("That document doesn't exist.");

export const repoId = z.uuid("That repo isn't in your project anymore.");

const page = z.int().min(1).max(10_000, "This PDF has too many pages.");

export const documentInput = z.object({
  projectId,
  keyId,
  model,
  name: z.string().trim().min(1).max(1000).transform((name) => name.slice(0, 200).toWellFormed()),
  pages: page,
  pieces: z.array(z.object({ page, content: z.string().min(1).max(2000) })).min(1, "There's no text in this PDF.").max(MAX_PIECES, "This PDF has too much text."),
});

export const deleteConfirmation = z.literal("DELETE", 'Type DELETE in capital letters to confirm.');
