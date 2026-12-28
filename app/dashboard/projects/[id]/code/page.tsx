import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { projectId } from "@/lib/validation";
import { Code } from "./code";
import { Connect } from "./connect";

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

  const { data: project, error } = await supabase.from("projects").select("name, repo").eq("id", id.data).maybeSingle();
  if (error) {
    logDbError("code: open", error);
    return <p role="alert" className="py-12 text-danger">Couldn&apos;t load this page. Please refresh it.</p>;
  }
  if (!project) notFound();

  const back = <Link href={`/dashboard/projects/${id.data}`} className="self-start text-sm link underline">← Back to the plan</Link>;
  return project.repo
    ? <Code key={project.repo} projectId={id.data} name={project.name} repo={project.repo} back={back} />
    : <Connect projectId={id.data} name={project.name} back={back} />;
}
