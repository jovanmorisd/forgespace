"use client";

import { ConfirmDialog, Dialog, useOpen } from "@/components/dialog";
import { button, input } from "@/components/form-styles";
import { Icon } from "@/components/icons";
import { Menu, MenuItem } from "@/components/menu";
import { ResultMessage } from "@/components/result-message";
import { useFormAction } from "@/lib/use-form-action";
import { createProject, deleteProject, updateProject } from "./actions";

type Project = { id: string; name: string; description: string };

export function NewProjectButton() {
  const dialog = useOpen();
  return (
    <>
      <button type="button" onClick={dialog.open} className={`${button} btn-primary gap-2`}>
        <Icon name="add" />
        New project
      </button>
      {dialog.isOpen && <ProjectDialog onClose={dialog.close} />}
    </>
  );
}

// The three dots of a project: change it or delete it.
export function ProjectMenu({ project }: { project: Project }) {
  const editing = useOpen();
  const deleting = useOpen();
  return (
    <>
      <Menu label={`More for ${project.name}`}>
        <MenuItem icon="edit" onClick={editing.open}>Edit name and description</MenuItem>
        <MenuItem icon="delete" isDanger onClick={deleting.open}>Delete project</MenuItem>
      </Menu>
      {editing.isOpen && <ProjectDialog project={project} onClose={editing.close} />}
      {deleting.isOpen && (
        <ConfirmDialog title={`Delete "${project.name}"?`} action={deleteProject} values={{ id: project.id }} onClose={deleting.close}>
          <p>Its plans, board, documents and the questions about them go with it. This can&apos;t be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

// For a new project, or to change one.
function ProjectDialog({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { result, pending, formProps } = useFormAction(project ? updateProject : createProject, onClose);
  const [label, busy] = project ? ["Save", "Saving…"] : ["Create project", "Creating…"];

  return (
    <Dialog title={project ? "Edit project" : "New project"} onClose={onClose}>
      <form {...formProps} className="flex flex-col gap-4">
        {project && <input type="hidden" name="id" value={project.id} />}
        <label className="flex flex-col gap-1.5 font-medium">
          Name
          <input name="name" defaultValue={project?.name} required maxLength={100} autoComplete="off" className={input} placeholder="e.g. Recipe sharing app" />
        </label>
        <label className="flex flex-col gap-1.5 font-medium">
          <span>Description <span className="font-normal text-soft">(optional)</span></span>
          <textarea
            name="description"
            defaultValue={project?.description}
            maxLength={2000}
            rows={5}
            className={input}
            placeholder="What's the idea? Who is it for? The more you write, the better the AI's plan."
          />
        </label>
        <ResultMessage result={result} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={`${button} btn-quiet`}>Cancel</button>
          <button type="submit" disabled={pending} className={`${button} btn-primary`}>{pending ? busy : label}</button>
        </div>
      </form>
    </Dialog>
  );
}
