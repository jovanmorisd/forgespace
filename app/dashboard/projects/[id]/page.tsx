import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { button } from "@/components/form-styles";
import { describeCall, type CallStats } from "@/lib/call-stats";
import { dayAndTime } from "@/lib/dates";
import { logDbError } from "@/lib/log";
import { planShape } from "@/lib/plan";
import { listKeys } from "@/lib/saved-keys";
import { requireUser } from "@/lib/supabase/server";
import { planId, projectId } from "@/lib/validation";
import { ProjectMenu } from "../../forms";
import { Planner } from "./planner";
import { SavedPlan } from "./saved-plan";

export const metadata: Metadata = { title: "Project · ForgeSpace" };

type Props = PageProps<"/dashboard/projects/[id]">;
type PlanRow = { id: number; notes: string; content: unknown; model_calls: CallStats | null };
type VersionRow = { id: number; created_at: string; model_calls: { model: string } | null };

export default function ProjectPage(props: Props) {
  return (
    <Suspense fallback={<p className="py-12 text-soft">Loading this project…</p>}>
      <Project {...props} />
    </Suspense>
  );
}

async function Project({ params, searchParams }: Props) {
  const id = projectId.safeParse((await params).id);
  const chosen = planId.optional().safeParse((await searchParams).plan); // like ?plan=12, or nothing for the newest
  if (!id.success || !chosen.success) notFound();
  const { supabase } = await requireUser();

  const plans = supabase
    .from("plans")
    .select("id, notes, content, model_calls(model, status, input_tokens, output_tokens, first_token_ms, total_ms)")
    .eq("project_id", id.data);
  const [project, versions, shown, tasks, lastCall, keys] = await Promise.all([
    supabase.from("projects").select("name, description").eq("id", id.data).maybeSingle(),
    supabase.from("plans").select("id, created_at, model_calls(model)").eq("project_id", id.data).order("id", { ascending: false }).limit(100),
    (chosen.data ? plans.eq("id", chosen.data) : plans.order("id", { ascending: false }).limit(1)).maybeSingle(),
    supabase.from("tasks").select("plan_id, status").eq("project_id", id.data),
    supabase
      .from("model_calls")
      .select("api_key_id, model")
      .eq("status", "ok")
      .not("api_key_id", "is", null)
      .not("first_token_ms", "is", null) // only calls that wrote something: embedding models can't
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle(),
    listKeys(supabase),
  ]);
  const error = project.error ?? versions.error ?? shown.error ?? tasks.error ?? lastCall.error;
  if (error) logDbError("project: open", error);
  if (error || !keys) {
    return <p role="alert" className="py-12 text-danger">Couldn&apos;t load this project. Please refresh the page.</p>;
  }
  const plan = shown.data as unknown as PlanRow | null;
  if (!project.data || (chosen.data && !plan)) notFound();
  const planVersions = versions.data as unknown as VersionRow[];
  const planOnBoard = tasks.data![0]?.plan_id; // every task on a board comes from the same plan

  const saved = plan && (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-sm break-words text-soft">
        {plan.notes && <p>You asked to consider: {plan.notes}</p>}
        {plan.model_calls ? (
          <>
            <p>{describeCall(plan.model_calls)}</p>
            <p>Written by AI. Read it, change what you don&apos;t like, then approve it.</p>
          </>
        ) : (
          <p>Edited by you.</p>
        )}
      </div>
      <SavedPlan
        id={plan.id}
        projectId={id.data}
        plan={planShape.parse(plan.content)}
        board={!tasks.data!.length ? "empty" : planOnBoard === plan.id ? "this plan" : "another plan"}
      />
    </article>
  );

  return (
    <div className="flex flex-col gap-10 py-10">
      <section className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h1 className="title min-w-0 text-4xl break-words">{project.data.name}</h1>
          <ProjectMenu project={{ id: id.data, ...project.data }} />
        </div>
        <p className="max-w-3xl leading-7 break-words whitespace-pre-line text-soft">
          {project.data.description || "No description yet. Add one with the three dots, so the AI knows your idea."}
        </p>
        <nav aria-label="This project" className="flex flex-wrap gap-3 pt-2">
          {tasks.data!.length > 0 && (
            <Link href={`/dashboard/projects/${id.data}/board`} className={`${button} btn-quiet`}>
              Open the board ({tasks.data!.filter((task) => task.status === "done").length} of {tasks.data!.length} done)
            </Link>
          )}
          <Link href={`/dashboard/projects/${id.data}/documents`} className={`${button} btn-quiet`}>Documents</Link>
          <Link href={`/dashboard/projects/${id.data}/code`} className={`${button} btn-quiet`}>Code</Link>
        </nav>
      </section>

      {keys.length ? (
        <Planner
          key={`${planVersions[0]?.id} ${plan?.id}`} // a new plan, or opening another one, starts this over
          projectId={id.data}
          keys={keys}
          // Start with what was used last, in a chat or for a plan.
          lastKeyId={lastCall.data?.api_key_id ?? keys[0].id}
          lastModel={lastCall.data?.model ?? ""}
        >
          {saved}
        </Planner>
      ) : (
        <>
          <div className="empty-box">
            <p>To make a plan you need an AI key. Free ones work too.</p>
            <Link href="/dashboard/keys" className={`${button} btn-primary`}>Go to AI keys</Link>
          </div>
          {saved}
        </>
      )}

      {planVersions.length > 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="title text-2xl">All plans for this project</h2>
          <ul className="flex flex-col gap-1">
            {planVersions.map((version) => (
              <li key={version.id} className="break-words">
                {version.id === plan?.id ? (
                  <span aria-current="page">{dayAndTime(version.created_at)} UTC</span>
                ) : (
                  <Link href={`?plan=${version.id}`} className="link underline">{dayAndTime(version.created_at)} UTC</Link>
                )}
                <span className="text-sm text-soft">
                  {" "}· {version.model_calls?.model ?? "edited by you"}
                  {version.id === planOnBoard && " · on your board"}
                  {version.id === plan?.id && " · shown above"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
