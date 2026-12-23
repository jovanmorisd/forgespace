import { refuse } from "@/lib/ask-model";
import { embedPieces } from "@/lib/embed";
import { explainAiError } from "@/lib/explain-ai-error";
import { explainDbError, logDbError } from "@/lib/log";
import { logCall } from "@/lib/log-call";
import { providers } from "@/lib/providers";
import { unlockKey } from "@/lib/saved-keys";
import { currentUser } from "@/lib/supabase/server";
import { documentId } from "@/lib/validation";

export const maxDuration = 90; // seconds. The provider gets 60 of them.

const BATCH = 32; // pieces per request. Free plans limit how much you may send per minute, and some servers accept no more.

// Indexes the next few pieces of a document and answers how many are left. The browser asks again until that's 0.
// That way no request takes long, and after a problem it goes on where it stopped.
export async function POST(request: Request) {
  const id = documentId.safeParse(await request.json().then((body) => body?.id).catch(() => null));
  if (!id.success) return refuse(400, id.error.issues[0].message);

  const user = await currentUser();
  if (!user) return refuse(401, "You're signed out. Refresh the page to sign in again.");
  const { supabase } = user;

  // RLS only finds the user's own documents.
  const [{ data: doc, error: docError }, { data: pieces, error: piecesError }] = await Promise.all([
    supabase.from("documents").select("name, model, api_key_id").eq("id", id.data).maybeSingle(),
    supabase.from("document_chunks").select("id, content").eq("document_id", id.data).is("embedding", null).order("id").limit(BATCH),
  ]);
  const error = docError ?? piecesError;
  if (error) {
    logDbError("index: load", error);
    return refuse(500, "Couldn't load this document. Please try again.");
  }
  if (!doc) return refuse(404, "This document doesn't exist anymore. Refresh the page.");
  if (!pieces!.length) return Response.json({ left: 0 });
  if (!doc.api_key_id) return refuse(400, "The key for this document was deleted. Delete the document and add it again with another key.");

  const saved = await unlockKey(supabase, doc.api_key_id, { willSave: true });
  if (!saved.ok) return refuse(saved.status, saved.message);
  if (saved.provider === "anthropic") return refuse(400, "Anthropic has no embedding models. Add the document again with another key.");

  const startedAt = Date.now();
  let problem: { message: string; code: number | null } | undefined;
  const { embeddings, tokens } = await embedPieces(
    { ...saved, provider: saved.provider },
    doc.model,
    doc.name,
    pieces!.map((piece) => piece.content),
  ).catch((error) => {
    problem = explainAiError(error, saved.baseUrl ? "The server" : providers[saved.provider], saved.key);
    return { embeddings: undefined, tokens: null };
  });
  if (!embeddings) problem ??= { message: "This model's answer can't be used for searching. Add the document again with another model.", code: null };

  await logCall(
    supabase,
    { ...saved, keyId: doc.api_key_id },
    { model: doc.model, status: problem ? "failed" : "ok", input_tokens: tokens, output_tokens: null, first_token_ms: null, total_ms: Date.now() - startedAt },
    problem?.code ?? null,
  );
  if (!embeddings) {
    // "Retry-After" tells the browser that waiting helps. Free plans often allow only a little per minute.
    if (problem!.code === 429) return new Response(problem!.message, { status: 429, headers: { "Retry-After": "60" } });
    return refuse(502, problem!.message);
  }

  const { data: left, error: saveError } = await supabase.rpc("save_embeddings", {
    of_document: id.data,
    vectors: pieces!.map((piece, i) => ({ id: piece.id, embedding: embeddings[i] })),
  });
  if (saveError) return refuse(500, explainDbError("index: save", saveError, "Couldn't save the index. Please try again."));
  return Response.json({ left });
}
