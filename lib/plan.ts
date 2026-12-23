import { parsePartialJson } from "ai";
import { z } from "zod";

// The shape of a plan. It forgives small mistakes ("Must" instead of "must", a missing detail, an item without a title),
// because models make them, and because a plan that's still being written is never complete.
const words = z.string().trim().catch("");
const item = { title: z.string().trim().min(1), detail: words };
const list = <T extends z.ZodType>(shape: T) =>
  z.array(z.unknown()).catch([]).transform((items) =>
    items.flatMap((one): z.infer<T>[] => {
      const read = shape.safeParse(one);
      return read.success ? [read.data] : []; // leave out what can't be used
    }),
  );

export const planShape = z.object({
  summary: words,
  requirements: list(
    z.object({ ...item, priority: z.string().trim().toLowerCase().pipe(z.enum(["must", "should", "could"])).catch("should") }),
  ),
  design: z
    .object({ overview: words, stack: list(z.object(item)), data: list(z.object(item)) })
    .catch({ overview: "", stack: [], data: [] }),
  milestones: list(
    z.object({
      title: item.title,
      tasks: list(z.object({ ...item, size: z.string().trim().toLowerCase().pipe(z.enum(["small", "medium", "large"])).catch("medium") })),
    }),
  ),
});
export type Plan = z.infer<typeof planShape>;

export const hasTasks = (plan: Plan) => plan.milestones.some(({ tasks }) => tasks.length);

// Models like to add things around the JSON: their thoughts, "Here is your plan:", or ``` marks.
function jsonIn(answer: string) {
  const text = answer.split("</think>").at(-1)!;
  const start = text.indexOf("{");
  return start < 0 ? "" : text.slice(start);
}

// As much of the plan as has arrived so far, to show while the model is still writing.
export async function readUnfinishedPlan(answer: string) {
  const { value } = await parsePartialJson(jsonIn(answer)); // closes the brackets that are still open
  const plan = planShape.safeParse(value).data;
  return plan?.summary || plan?.requirements.length ? plan : undefined;
}

// The strict check before a plan is saved.
export async function readFinishedPlan(answer: string): Promise<{ plan: Plan } | { problem: string }> {
  const json = jsonIn(answer);
  const { value, state } = await parsePartialJson(json.slice(0, json.lastIndexOf("}") + 1));
  const plan = planShape.safeParse(value).data;
  if (state === "successful-parse" && plan?.requirements.length && hasTasks(plan)) return { plan };

  return {
    problem: (await readUnfinishedPlan(answer))
      ? "The model didn't finish the plan, so it wasn't saved. Try again, or choose a model that can write longer answers."
      : "This model didn't answer with a usable plan, so nothing was saved. Try again, or choose a stronger model.",
  };
}
