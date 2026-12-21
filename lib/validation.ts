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

export const deleteConfirmation = z.literal("DELETE", 'Type DELETE in capital letters to confirm.');
