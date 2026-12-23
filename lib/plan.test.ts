import { describe, expect, it } from "vitest";
import { planShape, readFinishedPlan, readUnfinishedPlan } from "./plan";
import { example, planInstructions, planRequest } from "./plan-prompt";

const json = JSON.stringify(example, null, 2);
const planIn = async (answer: string) => {
  const read = await readFinishedPlan(answer);
  return "plan" in read ? read.plan : read.problem;
};

describe("the prompt", () => {
  it("shows the model exactly the shape we check for", () => {
    expect(planShape.parse(example)).toEqual(example);
    expect(planInstructions).toContain(json);
  });

  it("contains the project, and only the parts that were filled in", () => {
    expect(planRequest({ name: "Recipes", description: "Share recipes" }, "Use Python")).toBe(
      "Project: Recipes\n\nIdea:\nShare recipes\n\nAlso consider:\nUse Python\n\nWrite the plan as JSON.",
    );
    expect(planRequest({ name: "Recipes", description: "" }, "")).toBe("Project: Recipes\n\nWrite the plan as JSON.");
  });
});

describe("readFinishedPlan", () => {
  it("finds the plan, whatever the model writes around it", async () => {
    expect(await planIn(json)).toEqual(example);
    expect(await planIn("```json\n" + json + "\n```")).toEqual(example);
    expect(await planIn(`Here is your plan:\n\n${json}\n\nGood luck!`)).toEqual(example);
    expect(await planIn(`<think>Maybe {"summary": "no"}?</think>${json}`)).toEqual(example);
  });

  it("repairs small mistakes and leaves out what can't be used", async () => {
    const plan = await planIn(
      JSON.stringify({
        summary: 42,
        requirements: [{ title: " Log in ", priority: "MUST" }, { title: "Share", priority: "urgent" }, { detail: "no title" }, "text", null],
        milestones: [{ title: "First", tasks: [{ title: "Start", size: "Huge" }], extra: true }, { title: "Second", tasks: "none" }],
      }),
    );
    expect(plan).toEqual({
      summary: "",
      requirements: [{ title: "Log in", detail: "", priority: "must" }, { title: "Share", detail: "", priority: "should" }],
      design: { overview: "", stack: [], data: [] },
      milestones: [{ title: "First", tasks: [{ title: "Start", detail: "", size: "medium" }] }, { title: "Second", tasks: [] }],
    });
  });

  it("refuses a plan that breaks off, wherever that happens", async () => {
    // A cut near the start leaves nothing readable, so both messages are fine. Being saved never is.
    for (let end = 0; end < json.length; end++) expect(await planIn(json.slice(0, end))).toMatch(/saved/);
    expect(await planIn(json.slice(0, -40))).toContain("didn't finish");
  });

  it("refuses answers that aren't a plan", async () => {
    for (const answer of ["", "Sorry, I can't do that.", "[]", "{}", '{"summary":""}', "{ not json }"]) {
      expect(await planIn(answer)).toContain("usable plan");
    }
    expect(await planIn(JSON.stringify({ ...example, milestones: [] }))).toMatch(/saved/);
    expect(await planIn(JSON.stringify({ ...example, requirements: [] }))).toMatch(/saved/);
  });
});

describe("readUnfinishedPlan", () => {
  it("shows more and more of the plan while it's being written", async () => {
    let shown = 0;
    for (let end = 0; end <= json.length; end++) {
      const plan = await readUnfinishedPlan("```json\n" + json.slice(0, end));
      const size = plan ? JSON.stringify(plan).length : 0;
      if (end === json.length) expect(plan).toEqual(example);
      if (size) shown++;
      else expect(shown).toBe(0); // once something is on the screen it never disappears again
    }
    expect(shown).toBeGreaterThan(json.length / 2);
    expect(await readUnfinishedPlan("```json\n" + json + "\n```")).toEqual(example);
  });

  it("shows nothing while there's nothing to show", async () => {
    for (const answer of ["", "Let me think", "<think>{", "{"]) expect(await readUnfinishedPlan(answer)).toBeUndefined();
  });
});
