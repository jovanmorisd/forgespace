import type { Plan } from "@/lib/plan";

export const priorities = { must: "Must have", should: "Should have", could: "Could have" };

// Shows a plan, finished or still being written. Everything in it is untrusted AI text, so it's only ever shown as plain text.
export function PlanView({ plan }: { plan: Plan }) {
  const { overview, stack, data } = plan.design;
  return (
    <div className="flex flex-col gap-10 leading-7 break-words">
      <p>{plan.summary}</p>

      {plan.requirements.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Requirements</h2>
          <Items items={plan.requirements.map((item) => ({ ...item, note: priorities[item.priority] }))} />
        </section>
      )}

      {(overview || stack.length > 0 || data.length > 0) && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Design</h2>
          {overview && <p>{overview}</p>}
          {stack.length > 0 && <h3 className="font-semibold">Built with</h3>}
          <Items items={stack} />
          {data.length > 0 && <h3 className="font-semibold">What it stores</h3>}
          <Items items={data} />
        </section>
      )}

      {plan.milestones.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">Tasks</h2>
          <ol className="flex flex-col gap-6">
            {plan.milestones.map((milestone, index) => (
              <li key={index} className="flex flex-col gap-3">
                <h3 className="font-semibold">Step {index + 1}: {milestone.title}</h3>
                <Items items={milestone.tasks.map((item) => ({ ...item, note: item.size }))} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function Items({ items }: { items: { title: string; detail: string; note?: string }[] }) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-col divide-y divide-black/10 rounded-2xl border border-black/10 px-5 dark:divide-white/15 dark:border-white/15">
      {items.map((item, index) => (
        <li key={index} className="py-3">
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 font-medium">{item.title}</span>
            {item.note && <span className="shrink-0 text-sm text-zinc-500">{item.note}</span>}
          </div>
          {item.detail && <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">{item.detail}</p>}
        </li>
      ))}
    </ul>
  );
}
