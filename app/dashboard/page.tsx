import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectCount } from "@/components/backdrop";
import { StillScene } from "@/components/still-scene";
import { nameOf } from "@/lib/accounts";
import { day } from "@/lib/dates";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { NewProjectButton, ProjectMenu } from "./forms";

export const metadata: Metadata = { title: "Projects · ForgeSpace" };

type Project = { id: string; name: string; description: string; created_at: string };

export default function Dashboard() {
  // Reading the login cookie happens per request, so this part streams in after the page frame.
  // data-desktop: this page has no window around it, see "window" in app/globals.css.
  return (
    <div data-desktop>
      <Suspense fallback={<p className="py-12 text-soft">Loading your projects…</p>}>
        <Projects />
      </Suspense>
    </div>
  );
}

async function Projects() {
  const { supabase, claims } = await requireUser();

  // RLS returns only projects in the user's own workspaces: no filter needed, and none can be forgotten.
  const { data: rows, error } = await supabase
    .from("projects")
    .select("id, name, description, created_at")
    .order("created_at", { ascending: false });
  if (error) logDbError("dashboard: list projects", error);
  const projects = rows as Project[] | null;
  const name = nameOf(claims);

  return (
    <div className="flex flex-col gap-10 py-10">
      <ProjectCount count={projects?.length ?? 0} />
      <section className="welcome">
        {/* Only for the two backgrounds that have no picture of their own. */}
        <div className="absolute top-1/2 -right-20 -z-10 hidden w-[38rem] -translate-y-1/2 mask-[linear-gradient(90deg,transparent_12%,black_45%,black_80%,transparent_98%),linear-gradient(180deg,black_70%,transparent_97%)] mask-intersect md:simple:block">
          <StillScene name="city" className="w-full" />
        </div>
        <div className="max-w-full break-words md:max-w-[52%]">
          <h1 className="title text-4xl sm:text-6xl">{name ? `Welcome, ${name}` : "Welcome"}</h1>
          <p className="mt-3 text-lg">{projects?.length ? "Open a project, or start the next one." : "Start with an idea. One sentence is enough."}</p>
        </div>
        <NewProjectButton />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="title text-2xl">Your projects</h2>
        {error ? (
          <p role="alert" className="text-danger">Couldn&apos;t load your projects. Please refresh the page.</p>
        ) : projects?.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <li key={project.id} className="card relative flex min-h-40 flex-col gap-2 p-5 transition-transform motion-safe:hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="min-w-0 pt-2 text-lg leading-6 font-semibold break-words">
                    {/* after: makes the whole card one big link. The three dots lie above it. */}
                    <Link href={`/dashboard/projects/${project.id}`} className="after:absolute after:inset-0 after:rounded-2xl">{project.name}</Link>
                  </h3>
                  <div className="relative z-1 -mr-2"><ProjectMenu project={project} /></div>
                </div>
                {project.description && <p className="line-clamp-3 text-sm leading-6 break-words text-soft">{project.description}</p>}
                <p className="mt-auto pt-2 text-sm text-soft">Created {day(project.created_at)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-box">
            No projects yet. Press &quot;New project&quot;, and your first one appears here.
          </p>
        )}
      </section>
    </div>
  );
}
