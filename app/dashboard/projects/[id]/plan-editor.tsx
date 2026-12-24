"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { Dialog, useOpen } from "@/components/dialog";
import { button, input } from "@/components/form-styles";
import { ResultMessage } from "@/components/result-message";
import type { ActionResult } from "@/lib/action-result";
import type { Plan } from "@/lib/plan";
import { reach } from "@/lib/use-form-action";
import { savePlan } from "./actions";
import { priorities } from "./plan-view";

const newItem = { title: "", detail: "" };
const newTask = { ...newItem, size: "medium" as const };

// Edits a copy of the plan. Nothing is stored until you press Save, and then it becomes a new version.
// shortcut: a task can't move to another step, copy its text over until that turns out to be annoying
export function PlanEditor({ projectId, plan: saved, onCancel }: { projectId: string; plan: Plan; onCancel: () => void }) {
  const [plan, setPlan] = useState(saved);
  const [result, setResult] = useState<ActionResult>();
  const [isSaving, startSaving] = useTransition();
  const leaving = useOpen();
  const change = (changes: Partial<Plan>) => setPlan({ ...plan, ...changes });
  const changeDesign = (changes: Partial<Plan["design"]>) => change({ design: { ...plan.design, ...changes } });

  // Closing or refreshing the tab with unsaved changes: let the browser ask first.
  useEffect(() => {
    if (plan === saved) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [plan, saved]);

  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        startSaving(async () => {
          const problem = await reach(savePlan(projectId, plan)); // when it worked, this leads to the new version instead
          startSaving(() => setResult(problem));
        });
      }}
      className="flex flex-col gap-10"
    >
      <Text label="Summary" value={plan.summary} onChange={(summary) => change({ summary })} />

      <Section title="Requirements">
        <Items
          name="requirement"
          items={plan.requirements}
          blank={{ ...newItem, priority: "should" as const }}
          onChange={(requirements) => change({ requirements })}
          extra={(item, changeItem) => (
            <Choice label="Priority" value={item.priority} options={priorities} onChange={(priority) => changeItem({ priority })} />
          )}
        />
      </Section>

      <Section title="Design">
        <Text label="Overview" value={plan.design.overview} onChange={(overview) => changeDesign({ overview })} />
        <h3 className="font-semibold">Built with</h3>
        <Items name="tool" items={plan.design.stack} blank={newItem} onChange={(stack) => changeDesign({ stack })} />
        <h3 className="font-semibold">What it stores</h3>
        <Items name="kind of data" items={plan.design.data} blank={newItem} onChange={(data) => changeDesign({ data })} />
      </Section>

      <Section title="Tasks">
        <Rows
          name="step"
          rows={plan.milestones}
          blank={{ title: "", tasks: [newTask] }}
          onChange={(milestones) => change({ milestones })}
        >
          {(step, changeStep, number) => (
            <>
              <Title label={`Step ${number}`} value={step.title} onChange={(title) => changeStep({ title })} />
              <Items
                name="task"
                items={step.tasks}
                blank={newTask}
                onChange={(tasks) => changeStep({ tasks })}
                extra={(task, changeTask) => (
                  <Choice
                    label="Size"
                    value={task.size}
                    options={{ small: "small", medium: "medium", large: "large" }}
                    onChange={(size) => changeTask({ size })}
                  />
                )}
              />
            </>
          )}
        </Rows>
      </Section>

      <div className="sticky bottom-0 flex flex-col gap-3 border-t border-line bg-background/90 py-4 backdrop-blur-md">
        <ResultMessage result={result} />
        <div className="flex gap-3">
          <button type="submit" disabled={isSaving} className={`${button} btn-primary`}>
            {isSaving ? "Saving…" : "Save as new version"}
          </button>
          <button
            type="button"
            onClick={plan === saved ? onCancel : leaving.open}
            className={`${button} btn-quiet`}
          >
            Cancel
          </button>
        </div>
      </div>
      {leaving.isOpen && (
        <Dialog title="Throw away your changes?" onClose={leaving.close}>
          <p className="text-soft">The saved plan stays as it was.</p>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={leaving.close} className={`${button} btn-quiet`}>Go on editing</button>
            <button type="button" onClick={onCancel} className={`${button} btn-danger`}>Throw away</button>
          </div>
        </Dialog>
      )}
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="title text-2xl">{title}</h2>
      {children}
    </section>
  );
}

// A list you can add to, remove from and reorder. `children` draws the fields of one row.
function Rows<T extends { title: string }>({
  name,
  rows,
  blank,
  onChange,
  children,
}: {
  name: string;
  rows: T[];
  blank: T;
  onChange: (rows: T[]) => void;
  children: (row: T, change: (changes: Partial<T>) => void, number: number) => ReactNode;
}) {
  const move = (from: number, to: number) => onChange(rows.toSpliced(from, 1).toSpliced(to, 0, rows[from]));
  const small = "rounded-lg px-3 py-1.5 text-sm underline-offset-4 enabled:hover:underline disabled:opacity-30";
  return (
    <>
      {rows.length > 0 && (
        <ol className="flex flex-col gap-4">
          {rows.map((row, index) => (
            <li key={index} className="card flex flex-col gap-3 p-4">
              {children(row, (changes) => onChange(rows.with(index, { ...row, ...changes })), index + 1)}
              <div role="group" aria-label={`${name} ${index + 1}: ${row.title}`} className="flex flex-wrap justify-end">
                <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)} className={small}>Up</button>
                <button type="button" disabled={index === rows.length - 1} onClick={() => move(index, index + 1)} className={small}>Down</button>
                <button type="button" onClick={() => onChange(rows.toSpliced(index, 1))} className={`${small} text-danger`}>
                  Remove {name}
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <button type="button" onClick={() => onChange([...rows, blank])} className="self-start text-sm link underline">
        Add a {name}
      </button>
    </>
  );
}

// Rows with a title, a detail, and sometimes one more field.
function Items<T extends { title: string; detail: string }>({
  extra,
  items,
  ...list
}: {
  name: string;
  items: T[];
  blank: T;
  onChange: (items: T[]) => void;
  extra?: (item: T, change: (changes: Partial<T>) => void) => ReactNode;
}) {
  return (
    <Rows rows={items} {...list}>
      {(item, change) => (
        <>
          <Title label="Title" value={item.title} onChange={(title) => change({ title } as Partial<T>)} />
          <Text label="Detail" value={item.detail} onChange={(detail) => change({ detail } as Partial<T>)} />
          {extra?.(item, change)}
        </>
      )}
    </Rows>
  );
}

type Field = { label: string; value: string; onChange: (value: string) => void };

function Title({ label, value, onChange }: Field) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <input value={value} onChange={(e) => onChange(e.target.value)} required pattern=".*\S.*" title="Write a title" maxLength={300} className={input} />
    </label>
  );
}

function Text({ label, value, onChange }: Field) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={2} maxLength={2000} className={`${input} field-sizing-content`} />
    </label>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (value: T) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={input}>
        {(Object.keys(options) as T[]).map((option) => (
          <option key={option} value={option}>{options[option]}</option>
        ))}
      </select>
    </label>
  );
}
