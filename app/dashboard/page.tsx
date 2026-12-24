import Link from "next/link";
import { Suspense } from "react";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { button } from "@/components/form-styles";
import { StillScene } from "@/components/still-scene";
import { DeleteAccountForm, DeleteProjectButton, NewProjectForm } from "./forms";

type Project = { id: string; name: string; description: string; created_at: string };

export default function Dashboard() {
  // Reading the login cookie happens per request, so this part streams in after the page frame.
  return (
    <Suspense fallback={<p className="py-20 text-soft">Loading your account…</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const { supabase, claims } = await requireUser();

  // RLS returns only projects in the user's own workspaces: no filter needed, and none can be forgotten.
  const { data: rows, error } = await supabase
    .from("projects")
    .select("id, name, description, created_at")
    .order("created_at", { ascending: false });
  if (error) logDbError("dashboard: list projects", error);
  const projects = rows as Project[] | null;

  // Google tells us a name, an account with a password has none. Display only: never use user_metadata to decide permissions.
  const name = claims.user_metadata?.full_name as string | undefined;

  return (
    <div className="flex flex-col gap-10 py-12">
      <section className="card relative isolate flex flex-col gap-6 overflow-hidden p-6 sm:min-h-60 sm:justify-between sm:p-8">
        <div className="absolute top-1/2 -right-14 -z-10 w-[27rem] -translate-y-1/2 max-md:hidden">
          <StillScene name="city" className="w-full" />
        </div>
        <div className="break-words md:max-w-[52%]">
          <h1 className="title text-4xl sm:text-5xl">{name ? `Welcome, ${name}` : "Welcome"}</h1>
          <p className="mt-2 text-soft">Signed in as {claims.email}</p>
        </div>
        <form action={signOut}>
          <button type="submit" className={`${button} btn-quiet`}>Sign out</button>
        </form>
      </section>

      <section className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-4">
          <h2 className="title text-2xl">Your projects</h2>
          {error ? (
            <p role="alert" className="text-danger">Couldn&apos;t load your projects. Please refresh the page.</p>
          ) : projects?.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {projects.map((project) => (
                <li key={project.id} className="card flex flex-col gap-2 p-5">
                  <h3 className="font-semibold break-words">
                    <Link href={`/dashboard/projects/${project.id}`} className="link text-lg">{project.name}</Link>
                  </h3>
                  {project.description && (
                    <p className="text-sm leading-6 break-words whitespace-pre-line text-soft">
                      {project.description}
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-2 text-sm text-soft">
                    <span>Created {new Date(project.created_at).toISOString().slice(0, 10)}</span>
                    <DeleteProjectButton id={project.id} name={project.name} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-soft">No projects yet. Create your first one here.</p>
          )}
        </div>
        <NewProjectForm />
      </section>

      <section>
        <DeleteAccountForm />
      </section>
    </div>
  );
}
