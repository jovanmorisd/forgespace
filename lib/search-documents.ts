import "server-only";
import { refuse } from "./ask-model";
import { takeTurns, type Source } from "./citations";
import { embedWithKey } from "./embed-with-key";
import { logDbError } from "./log";
import type { Supabase } from "./supabase/server";

type Piece = { id: number; name: string; page: number; content: string };

const PASSAGES = 8; // about 2,500 tokens: enough for most questions, and little enough for free plans

// Finds the passages of a project's documents that fit best. A Response means it didn't work: it tells the user why.
export async function searchDocuments(supabase: Supabase, projectId: string, queries: string[], chatKeyId: string): Promise<Source[] | Response> {
  // RLS only finds the user's own documents.
  const { data: docs, error } = await supabase
    .from("documents")
    .select("model, api_key_id")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) {
    logDbError("search: load documents", error);
    return refuse(500, "Couldn't load this project's documents. Please try again.");
  }

  // A question must be turned into numbers by the same model as the documents. Usually that's one model for all of them.
  const keyOf = new Map<string, string | null>();
  for (const { model, api_key_id } of docs) keyOf.set(model, keyOf.get(model) ?? api_key_id);

  const results = await Promise.all(
    [...keyOf].map(async ([model, keyId]) => {
      const question = await embedWithKey(supabase, keyId ?? chatKeyId, model, queries);
      if ("message" in question) {
        const tried = keyId ? "" : " The key they were added with is gone, so we tried the one you chose here.";
        return refuse(question.status, `Couldn't search your documents with ${model}.${tried} ${question.message}`);
      }
      return Promise.all(
        question.embeddings.map((numbers) =>
          supabase.rpc("search_documents", { in_project: projectId, with_model: model, question: JSON.stringify(numbers) }),
        ),
      );
    }),
  );

  const lists: Piece[][] = [];
  for (const result of results) {
    if (result instanceof Response) return result;
    for (const { data, error } of result) {
      if (error) {
        logDbError("search: search_documents", error);
        return refuse(500, "Couldn't search your documents. Please try again.");
      }
      lists.push(data as Piece[]);
    }
  }
  const pieces = takeTurns(lists, PASSAGES);
  if (!pieces.length) return refuse(400, "This project has no documents that can be searched. Open its Documents page and check that one is ready.");
  return pieces.map(({ name, page, content }, i) => ({ number: i + 1, name, page, text: content }));
}
