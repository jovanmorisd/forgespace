import { openKey, refuse, streamAnswer } from "@/lib/ask-model";
import { explainDbError, logDbError } from "@/lib/log";
import { readFinishedPlan } from "@/lib/plan";
import { planInstructions, planRequest } from "@/lib/plan-prompt";
import { planInput } from "@/lib/validation";

export const maxDuration = 300; // seconds: the most Vercel's free plan allows

export async function POST(request: Request) {
  const input = planInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return refuse(400, input.error.issues[0].message);
  const { projectId, keyId, model, notes } = input.data;

  const access = await openKey(keyId);
  if (access instanceof Response) return access;
  const { supabase } = access;

  // RLS only finds the user's own projects.
  const { data: project, error } = await supabase
    .from("projects")
    .select("workspace_id, name, description")
    .eq("id", projectId)
    .maybeSingle();
  if (error) {
    logDbError("plan: load project", error);
    return refuse(500, "Couldn't load this project. Please try again.");
  }
  if (!project) return refuse(404, "This project doesn't exist anymore.");

  return streamAnswer({
    request,
    access,
    model,
    instructions: planInstructions,
    messages: [{ role: "user", content: planRequest(project, notes) }],
    save: async (answer, call) => {
      if (call.status !== "ok") return; // half a plan isn't kept
      const read = await readFinishedPlan(answer);
      if ("problem" in read) return read.problem;

      const { error } = await supabase
        .from("plans")
        .insert({ project_id: projectId, workspace_id: project.workspace_id, notes, content: read.plan, model_call_id: call.id });
      if (error) {
        const reason = explainDbError("plan: save", error, "Something went wrong on our side.");
        return `This plan wasn't saved and will be gone when you leave the page. Copy it if you need it. ${reason}`;
      }
    },
  });
}
