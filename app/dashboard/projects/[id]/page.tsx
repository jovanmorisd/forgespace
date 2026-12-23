import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { describeCall, type CallStats } from "@/lib/call-stats";
import { logDbError } from "@/lib/log";
import { planShape } from "@/lib/plan";
import { listKeys } from "@/lib/saved-keys";
import { requireUser } from "@/lib/supabase/server";
import { planId, projectId } from "@/lib/validation";
import { DeletePlanButton } from "./delete-plan";
import { PlanView } from "./plan-view";
import { Planner } from "./planner";

export const metadata: Metadata = { title: "Project · ForgeSpace" };

type Props = PageProps<"/dashboard/projects/[id]">;
type PlanRow = { id: number; notes: string; content: unknown; model_calls: CallStats | null };

const dateAndTime = (date: string) => `${new Date(date).toISOString().slice(0, 16).replace("T", " ")} UTC`;

export default function ProjectPage(props: Props) {
  return (
    <Suspense fallback={<p className="py-12 text-zinc-500">Loading this project…</p>}>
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
  const [project, versions, shown, lastCall, keys] = await Promise.all([
    supabase.from("projects").select("name, description").eq("id", id.data).maybeSingle(),
    supabase.from("plans").select("id, created_at").eq("project_id", id.data).order("id", { ascending: false }).limit(100),
    (chosen.data ? plans.eq("id", chosen.data) : plans.order("id", { ascending: false }).limit(1)).maybeSingle(),
    supabase
      .from("model_calls")
      .select("api_key_id, model")
      .eq("status", "ok")
      .not("api_key_id", "is", null)
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle(),
    listKeys(supabase),
  ]);
  const error = project.error ?? versions.error ?? shown.error ?? lastCall.error;
  if (error) logDbError("project: open", error);
  if (error || !keys) {
    return <p role="alert" className="py-12 text-red-600 dark:text-red-400">Couldn&apos;t load this project. Please refresh the page.</p>;
  }
  const plan = shown.data as unknown as PlanRow | null;
  if (!project.data || (chosen.data && !plan)) notFound();

  const saved = plan && (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-sm break-words text-zinc-500">
        {plan.notes && <p>You asked to consider: {plan.notes}</p>}
        {plan.model_calls && <p>{describeCall(plan.model_calls)}</p>}
        <p>Written by AI. Check it before you build on it.</p>
      </div>
      <PlanView plan={planShape.parse(plan.content)} />
      <DeletePlanButton id={plan.id} projectId={id.data} />
    </article>
  );

  return (
    <div className="flex flex-col gap-10 py-12">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight break-words">{project.data.name}</h1>
        <p className="mt-2 leading-7 break-words whitespace-pre-line text-zinc-600 dark:text-zinc-400">
          {project.data.description || "No description yet. Tell the AI about your idea in the box below."}
        </p>
      </section>

      {keys.length ? (
        <Planner
          key={`${versions.data![0]?.id} ${plan?.id}`} // a new plan, or opening another one, starts this over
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
          <p className="leading-7">
            To make a plan you need an AI key.{" "}
            <Link href="/dashboard/keys" className="underline underline-offset-4">Connect one first</Link>, free ones work too.
          </p>
          {saved}
        </>
      )}

      {versions.data!.length > 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">All plans for this project</h2>
          <ul className="flex flex-col gap-1">
            {versions.data!.map((version) => (
              <li key={version.id}>
                {version.id === plan?.id ? (
                  <span aria-current="page">{dateAndTime(version.created_at)} (shown above)</span>
                ) : (
                  <Link href={`?plan=${version.id}`} className="underline underline-offset-4">{dateAndTime(version.created_at)}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
