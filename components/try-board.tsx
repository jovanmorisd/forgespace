"use client";

import { useRef, useState } from "react";

const columns = ["To do", "Doing", "Done"];
const start = [
  { title: "Create the project", column: 2 },
  { title: "Show one recipe", column: 1 },
  { title: "Add a recipe with a photo", column: 0 },
  { title: "Let family members sign in", column: 0 },
];

// A small board on the home page to play with. The real one is app/dashboard/projects/[id]/board/board.tsx.
export function TryBoard() {
  const [tasks, setTasks] = useState(start);
  const [news, setNews] = useState("");
  const lastMoved = useRef<string>(null);

  function move(title: string, column: number) {
    lastMoved.current = title;
    setTasks(tasks.map((task) => (task.title === title ? { ...task, column } : task)));
    setNews(`"${title}" is now in ${columns[column]}.`);
  }

  return (
    <div>
      <p role="status" className="sr-only">{news}</p>
      <div className="grid gap-5 sm:grid-cols-3">
        {columns.map((name, column) => (
          <div key={name} className="flex min-h-40 flex-col gap-3 rounded-2xl bg-edge/50 p-4">
            <h3 className="font-semibold">{name}</h3>
            {tasks.filter((task) => task.column === column).map((task) => {
              const next = (column + 1) % columns.length;
              return (
                <div key={task.title} className="card flex flex-col gap-3 bg-background p-4">
                  <span className="font-medium">{task.title}</span>
                  <button
                    type="button"
                    // A moved card is a new element, so the old one takes the keyboard focus with it. Give it back.
                    ref={(button) => {
                      if (lastMoved.current === task.title && document.activeElement === document.body) button?.focus({ preventScroll: true });
                    }}
                    onClick={() => move(task.title, next)}
                    aria-label={`Move "${task.title}" to ${columns[next]}`}
                    className="link -my-3 min-h-11 self-start text-sm font-semibold"
                  >
                    Move to {columns[next]}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
