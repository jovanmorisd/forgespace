import { useMemo, useState } from "react";
import { input } from "@/components/form-styles";
import type { CodeFile } from "@/lib/github";

type Folder = { folders: Map<string, Folder>; files: string[] };
const MOST_HITS = 100;

const emptyFolder = (): Folder => ({ folders: new Map(), files: [] });

function makeTree(files: CodeFile[]) {
  const tree = emptyFolder();
  for (const { path } of files) {
    let place = tree;
    for (const name of path.split("/").slice(0, -1)) {
      if (!place.folders.has(name)) place.folders.set(name, emptyFolder());
      place = place.folders.get(name)!;
    }
    place.files.push(path);
  }
  return tree;
}

// "a/b/c.ts" lies in "a" and in "a/b".
const foldersOf = (path = "") => path.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"));

// All files, as folders you can open or as a list of what you searched for.
export function FileList({ files, current, onOpen }: { files: CodeFile[]; current?: string; onOpen: (path: string) => void }) {
  const [wanted, setWanted] = useState("");
  const [open, setOpen] = useState(() => new Set(foldersOf(current)));
  const tree = useMemo(() => makeTree(files), [files]);

  const search = wanted.trim().toLowerCase();
  const hits = search ? files.filter(({ path }) => path.toLowerCase().includes(search)) : [];

  const choose = (path: string) => {
    setOpen(new Set([...open, ...foldersOf(path)])); // so you see where it lies when you stop searching
    onOpen(path);
  };
  const toggle = (path: string) => {
    const next = new Set(open);
    if (!next.delete(path)) next.add(path);
    setOpen(next);
  };

  return (
    <>
      <label className="p-3 pb-0">
        <span className="sr-only">Find a file</span>
        <input type="search" value={wanted} onChange={(e) => setWanted(e.target.value)} placeholder="Find a file" autoComplete="off" autoCapitalize="none" spellCheck={false} className={input} />
      </label>
      <div className="relative min-h-0 flex-1 scrollbar-thin overflow-auto p-3 max-lg:max-h-[50dvh]">
        {search ? (
          <>
            <ul>
              {hits.slice(0, MOST_HITS).map(({ path }) => (
                <li key={path}>
                  <button type="button" aria-current={path === current} onClick={() => choose(path)} className="file-row wrap-anywhere">{path}</button>
                </li>
              ))}
            </ul>
            <p role="status" className="px-2.5 py-2 text-sm text-soft empty:hidden">
              {!hits.length ? "No file has this in its name." : hits.length > MOST_HITS && `And ${(hits.length - MOST_HITS).toLocaleString("en")} more. Type a little more to find yours.`}
            </p>
          </>
        ) : (
          <Tree folder={tree} open={open} current={current} onToggle={toggle} onOpen={choose} />
        )}
      </div>
    </>
  );
}

function Tree({ folder, path = "", depth = 0, ...rest }: {
  folder: Folder;
  path?: string;
  depth?: number;
  open: Set<string>;
  current?: string;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
}) {
  const { open, current, onToggle, onOpen } = rest;
  return (
    <ul>
      {[...folder.folders].map(([name, inside]) => {
        const here = path ? `${path}/${name}` : name;
        const isOpen = open.has(here);
        return (
          <li key={name}>
            <button type="button" aria-expanded={isOpen} onClick={() => onToggle(here)} className="file-row font-semibold" style={{ paddingLeft: `${0.5 + depth * 0.95}rem` }}>
              <svg viewBox="0 0 10 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={`w-3 shrink-0 text-soft transition-transform ${isOpen ? "rotate-90" : ""}`}>
                <path d="m3 2 4 4-4 4" />
              </svg>
              <span className="min-w-0 truncate">{name}</span>
            </button>
            {isOpen && <Tree folder={inside} path={here} depth={depth + 1} {...rest} />}
          </li>
        );
      })}
      {folder.files.map((file) => (
        <li key={file}>
          <button type="button" aria-current={file === current} title={file} onClick={() => onOpen(file)} className="file-row" style={{ paddingLeft: `${1.8 + depth * 0.95}rem` }}>
            <span className="min-w-0 truncate">{file.split("/").at(-1)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
