"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { reach } from "@/lib/use-form-action";
import type { TaskStatus } from "@/lib/validation";
import { moveTask } from "./actions";

export type Task = { id: number; step: string; title: string; detail: string; size: string; status: TaskStatus };

const columns: Record<TaskStatus, string> = { todo: "To do", doing: "Doing", done: "Done" };
const statuses = Object.keys(columns) as TaskStatus[];

export function Board({ tasks: saved }: { tasks: Task[] }) {
  // Shows a move right away, before the server has saved it. If saving fails, the task jumps back by itself.
  const [tasks, showMove] = useOptimistic(saved, (tasks, moved: Pick<Task, "id" | "status">) =>
    tasks.map((task) => (task.id === moved.id ? { ...task, status: moved.status } : task)),
  );
  const [, startMove] = useTransition();
  const [problem, setProblem] = useState<string>();
  const [news, setNews] = useState("");
  const lastMoved = useRef<number>(null);
  // Next.js keeps a page you leave alive in the background. Don't greet people with an old error when they come back.
  useEffect(() => () => setProblem(undefined), []);

  function move(id: number, status: TaskStatus) {
    const task = tasks.find((task) => task.id === id);
    if (!task || task.status === status) return;
    lastMoved.current = id;
    startMove(async () => {
      showMove({ id, status });
      const { ok, message } = await reach(moveTask(id, status));
      startMove(() => {
        setProblem(ok ? undefined : message);
        setNews(ok ? `"${task.title}" is now in ${columns[status]}.` : "");
      });
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
      <p role="status" className="sr-only">{news}</p>
      <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-3">
        {statuses.map((status) => {
          const inColumn = tasks.filter((task) => task.status === status);
          return (
            <section
              key={status}
              onDragOver={(e) => e.preventDefault()} // allows dropping here
              onDrop={(e) => {
                e.preventDefault();
                move(Number(e.dataTransfer.getData("text/plain")), status);
              }}
              className="flex min-h-32 flex-col gap-3 rounded-2xl bg-edge/50 p-4"
            >
              <h2 className="px-1 font-semibold">
                {columns[status]} <span className="font-normal text-soft">{inColumn.length}</span>
              </h2>
              <ul className="flex flex-col gap-3">
                {inColumn.map((task) => (
                  <li
                    key={task.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", String(task.id))}
                    // A moved card is a new element in another column, so the old one takes the focus with it.
                    // Give it back, or keyboard users start over at the top of the page.
                    tabIndex={-1}
                    ref={(card) => {
                      if (lastMoved.current === task.id && document.activeElement === document.body) card?.focus({ preventScroll: true });
                    }}
                    className="card flex cursor-grab flex-col gap-2 bg-background p-4 break-words"
                  >
                    <p className="text-sm text-soft">{task.step} · {task.size}</p>
                    <h3 className="font-medium">{task.title}</h3>
                    {task.detail && <p className="text-sm leading-6 text-soft">{task.detail}</p>}
                    <p className="-my-2 flex flex-wrap items-center gap-x-4 text-sm text-soft">
                      Move to
                      {statuses.filter((other) => other !== status).map((other) => (
                        <button
                          key={other}
                          type="button"
                          onClick={() => move(task.id, other)}
                          aria-label={`Move "${task.title}" to ${columns[other]}`}
                          className="link min-h-11 font-semibold"
                        >
                          {columns[other]}
                        </button>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
