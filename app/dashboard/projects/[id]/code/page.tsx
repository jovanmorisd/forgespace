import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { projectId } from "@/lib/validation";
import { Code, type Repo } from "./code";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Code · ForgeSpace" };

type Props = PageProps<"/dashboard/projects/[id]/code">;

export default function CodePage({ params }: Props) {
  return (
    <Suspense fallback={<p className="py-12 text-soft">Loading your code…</p>}>
      <LoadedCode params={params} />
    </Suspense>
  );
}

async function LoadedCode({ params }: Pick<Props, "params">) {
  const id = projectId.safeParse((await params).id);
  if (!id.success) notFound();
  const { supabase } = await requireUser();

  const [project, saved] = await Promise.all([
    supabase.from("projects").select("name").eq("id", id.data).maybeSingle(),
    supabase.from("project_repos").select("id, repo").eq("project_id", id.data).order("created_at"),
  ]);
  const error = project.error ?? saved.error;
  if (error) {
    logDbError("code: open", error);
    return <p role="alert" className="py-12 text-danger">Couldn&apos;t load this page. Please refresh it.</p>;
  }
  if (!project.data) notFound();
  const { name } = project.data;
  const repos = saved.data as Repo[];

  const back = <Link href={`/dashboard/projects/${id.data}`} className="self-start text-sm link underline">← Back to the plan</Link>;
  if (repos.length) return <Code projectId={id.data} name={name} repos={repos} back={back} />;
  return (
    <div className="flex flex-col gap-8 py-10">
      <section className="flex flex-col gap-2">
        {back}
        <h1 className="title text-4xl break-words">Code of {name}</h1>
        <p className="max-w-2xl leading-7 text-soft">
          Is your code on GitHub? Then import it, and you can look through all its files right here, next to your plan.
        </p>
      </section>
      <div className="card max-w-2xl p-5 sm:p-6"><ImportForm projectId={id.data} /></div>
    </div>
  );
}
