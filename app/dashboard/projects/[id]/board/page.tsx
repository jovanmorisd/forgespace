import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { projectId } from "@/lib/validation";
import { Board, type Task } from "./board";

export const metadata: Metadata = { title: "Board · ForgeSpace" };

type Props = PageProps<"/dashboard/projects/[id]/board">;

export default function BoardPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="py-12 text-zinc-500">Loading the board…</p>}>
      <LoadedBoard params={params} />
    </Suspense>
  );
}

async function LoadedBoard({ params }: Pick<Props, "params">) {
  const id = projectId.safeParse((await params).id);
  if (!id.success) notFound();
  const { supabase } = await requireUser();

  const [project, tasks] = await Promise.all([
    supabase.from("projects").select("name").eq("id", id.data).maybeSingle(),
    supabase.from("tasks").select("id, step, title, detail, size, status").eq("project_id", id.data).order("id"),
  ]);
  const error = project.error ?? tasks.error;
  if (error) {
    logDbError("board: open", error);
    return <p role="alert" className="py-12 text-red-600 dark:text-red-400">Couldn&apos;t load this board. Please refresh the page.</p>;
  }
  if (!project.data) notFound();
  const rows = tasks.data as Task[];

  return (
    <div className="flex flex-col gap-8 py-12">
      <section className="flex flex-col gap-2">
        <Link href={`/dashboard/projects/${id.data}`} className="self-start text-sm underline underline-offset-4">← Back to the plan</Link>
        <h1 className="text-3xl font-semibold tracking-tight break-words">{project.data.name}</h1>
        {rows.length > 0 && (
          <p className="text-zinc-600 dark:text-zinc-400">
            {rows.filter((task) => task.status === "done").length} of {rows.length} tasks done. To change a task, edit the plan and approve it again.
          </p>
        )}
      </section>
      {rows.length ? <Board tasks={rows} /> : <p className="leading-7">No tasks yet. They appear here when you approve a plan.</p>}
    </div>
  );
}
