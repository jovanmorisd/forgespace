import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { logDbError } from "@/lib/log";
import { listKeys } from "@/lib/saved-keys";
import { requireUser } from "@/lib/supabase/server";
import { projectId } from "@/lib/validation";
import { Documents, type Document } from "./documents";

export const metadata: Metadata = { title: "Documents · ForgeSpace" };

type Props = PageProps<"/dashboard/projects/[id]/documents">;
type Row = Omit<Document, "waiting"> & { api_key_id: string | null; document_chunks: { count: number }[] };

export default function DocumentsPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="py-12 text-zinc-500">Loading your documents…</p>}>
      <LoadedDocuments params={params} />
    </Suspense>
  );
}

async function LoadedDocuments({ params }: Pick<Props, "params">) {
  const id = projectId.safeParse((await params).id);
  if (!id.success) notFound();
  const { supabase } = await requireUser();

  const [project, documents, allKeys] = await Promise.all([
    supabase.from("projects").select("name").eq("id", id.data).maybeSingle(),
    supabase
      .from("documents")
      .select("id, name, pages, pieces, model, api_key_id, created_at, document_chunks(count)")
      .eq("project_id", id.data)
      .is("document_chunks.embedding", null) // so this counts only the pieces that aren't indexed yet
      .order("created_at", { ascending: false }),
    listKeys(supabase),
  ]);
  const error = project.error ?? documents.error;
  if (error) logDbError("documents: open", error);
  if (error || !allKeys) {
    return <p role="alert" className="py-12 text-red-600 dark:text-red-400">Couldn&apos;t load your documents. Please refresh the page.</p>;
  }
  if (!project.data) notFound();
  const rows = documents.data as unknown as Row[];
  const keys = allKeys.filter((key) => key.provider !== "anthropic"); // Anthropic has no embedding models
  const lastKey = keys.find((key) => key.id === rows[0]?.api_key_id);

  return (
    <div className="flex flex-col gap-8 py-12">
      <section className="flex flex-col gap-2">
        <Link href={`/dashboard/projects/${id.data}`} className="self-start text-sm underline underline-offset-4">← Back to the plan</Link>
        <h1 className="text-3xl font-semibold tracking-tight break-words">Documents for {project.data.name}</h1>
        <p className="max-w-2xl leading-7 text-zinc-600 dark:text-zinc-400">
          Add PDFs your project needs, like a manual or a syllabus. Soon you can ask questions about them, and every answer names the page it comes from.
        </p>
      </section>
      <Documents
        projectId={id.data}
        documents={rows.map(({ document_chunks: [{ count }], ...document }) => ({ ...document, waiting: count }))}
        keys={keys}
        // Start with what this project used last: documents with the same model can be searched together.
        lastKeyId={lastKey?.id ?? keys[0]?.id}
        lastModel={lastKey ? rows[0].model : ""}
      />
    </div>
  );
}
