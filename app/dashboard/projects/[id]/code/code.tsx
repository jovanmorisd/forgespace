"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CodeView } from "@/components/code-view";
import { ConfirmDialog, Dialog, useOpen } from "@/components/dialog";
import { button } from "@/components/form-styles";
import { Icon } from "@/components/icons";
import { linkOnGitHub, listFiles, readFile, type CodeFile, type Listing } from "@/lib/github";
import { removeRepo } from "./actions";
import { FileList } from "./file-list";
import { ImportForm } from "./import-form";

const LONGEST = 200_000; // bytes. Longer files are almost never written by people, and would make the page slow.
const size = (bytes: number) => (bytes < 1_000_000 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

export type Repo = { id: string; repo: string };

// The GitHub repos of a project. Which one you see and which file is open stand in the address, so Back and refreshing work.
export function Code({ projectId, name, repos, back }: { projectId: string; name: string; repos: Repo[]; back: ReactNode }) {
  const importing = useOpen();
  const removing = useOpen();
  const address = useSearchParams();
  const found = repos.find(({ repo }) => repo === address.get("repo"));
  const shown = found ?? repos[0];

  const show = (repo: string) => window.history.pushState(null, "", `?${new URLSearchParams({ repo })}`);

  return (
    <div data-wide className="flex flex-1 flex-col gap-5 py-7">
      <section className="flex flex-col gap-2">
        {back}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <h1 className="title min-w-0 text-4xl break-words">Code of {name}</h1>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={importing.open} className={`${button} btn-quiet gap-2`}><Icon name="add" />Import another repo</button>
            <button type="button" onClick={removing.open} className={`${button} btn-quiet gap-2 text-danger`}><Icon name="delete" />Remove this repo</button>
          </div>
        </div>
      </section>
      {repos.length > 1 && (
        <nav aria-label="GitHub repos" className="flex flex-wrap gap-2">
          {repos.map(({ id, repo }) => (
            <button
              key={id}
              type="button"
              aria-current={repo === shown.repo}
              onClick={() => show(repo)}
              className="min-h-10 rounded-full border border-line bg-surface px-4 text-[0.95rem] font-medium break-all hover:border-soft aria-[current=true]:border-accent aria-[current=true]:bg-accent aria-[current=true]:text-white"
            >
              {repo}
            </button>
          ))}
        </nav>
      )}
      <Files key={shown.id} repo={shown.repo} wanted={found && address.get("file")} />
      {importing.isOpen && (
        <Dialog title="Import another repo" onClose={importing.close}>
          <ImportForm
            projectId={projectId}
            whenDone={({ id }) => {
              importing.close();
              show(id!);
            }}
          />
        </Dialog>
      )}
      {removing.isOpen && (
        <ConfirmDialog title={`Remove ${shown.repo}?`} action={removeRepo} values={{ id: shown.id }} label="Remove" busy="Removing…" onClose={removing.close}>
          <p>It disappears from this project in ForgeSpace. On GitHub nothing changes, and you can import it again at any time.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

// The files of one repo. The browser gets them from GitHub itself, so our server never sees them.
function Files({ repo, wanted }: { repo: string; wanted?: string | null }) {
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ attempt: number; listing?: Listing; problem?: string }>();
  const shown = useRef<HTMLElement>(null);
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    let isOld = false;
    listFiles(repo, { fresh: attempt > 0 }).then(
      (listing) => !isOld && setAnswer({ attempt, listing }),
      // Keep showing what we have when reading it again fails.
      (error: Error) => !isOld && setAnswer((before) => ({ attempt, listing: before?.listing, problem: error.message })),
    );
    return () => {
      isOld = true;
    };
  }, [repo, attempt]);

  const { listing, problem } = answer ?? {};
  const isReading = answer?.attempt !== attempt;
  const file = listing && (wanted ? listing.files.find(({ path }) => path === wanted) : (listing.files.find(({ path }) => /^readme(\.|$)/i.test(path)) ?? listing.files[0]));

  function open(path: string) {
    window.history.pushState(null, "", `?${new URLSearchParams({ repo, file: path })}`);
    if (!matchMedia("(width >= 64rem)").matches) shown.current?.scrollIntoView(); // on a phone the code is below the list
  }

  return (
    <>
      <div className="-my-1 flex flex-wrap items-center gap-x-4 text-soft">
        <p className="min-w-0 leading-7 break-words">
          <a href={`https://github.com/${repo}`} target="_blank" rel="noreferrer" className="link underline">{repo}</a> on GitHub
          {listing && `, ${listing.files.length.toLocaleString("en")} ${listing.files.length === 1 ? "file" : "files"}`}
        </p>
        <button type="button" disabled={isReading} onClick={() => setAttempt(attempt + 1)} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium link disabled:text-soft">
          <Icon name="again" width="16" height="16" />
          {isReading ? "Reading…" : problem ? "Try again" : "Read it again"}
        </button>
      </div>
      {isReading && <p role="status" className="sr-only">Reading the list of files from GitHub…</p>}
      {!isReading && problem && <p role="alert" className="text-danger">{problem}</p>}
      {listing?.isCutOff && <p className="text-sm text-soft">This repo is so big that GitHub only lists a part of its files.</p>}
      {listing && (
        <div className="grid min-w-0 gap-5 lg:h-0 lg:min-h-[28rem] lg:grow lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
          <section ref={list} aria-label="Files" className="card flex min-h-0 min-w-0 scroll-mt-4 flex-col overflow-hidden">
            <FileList files={listing.files} current={file?.path} onOpen={open} />
          </section>
          <section ref={shown} aria-label={file ? `The file ${file.path}` : "The file"} className="card flex min-h-0 min-w-0 scroll-mt-4 flex-col overflow-hidden max-lg:h-[calc(100dvh-var(--dock)-1.5rem)]">
            {file ? (
              <OpenFile key={`${listing.version} ${file.path}`} repo={repo} version={listing.version} file={file} onBack={() => list.current?.scrollIntoView()} />
            ) : (
              <p className="p-6 leading-7 text-soft">{wanted ? `There is no file called ${wanted} in this repo anymore. Choose another one from the list.` : "This repo has no files yet."}</p>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function OpenFile({ repo, version, file: { path, size: bytes }, onBack }: { repo: string; version: string; file: CodeFile; onBack: () => void }) {
  const [answer, setAnswer] = useState<{ text?: string; problem?: string }>();
  const [attempt, setAttempt] = useState(0);
  const isLong = bytes > LONGEST;
  const folders = path.split("/");
  const name = folders.pop();

  useEffect(() => {
    if (isLong) return;
    let isOld = false;
    readFile(repo, version, path).then(
      (text) => !isOld && setAnswer({ text }),
      (error: Error) => !isOld && setAnswer({ problem: error.message }),
    );
    return () => {
      isOld = true;
    };
  }, [repo, version, path, isLong, attempt]);

  // Colouring takes a moment for long files, so only do it once.
  const text = answer?.text;
  const code = useMemo(() => text !== undefined && <CodeView path={path} code={text} />, [path, text]);

  return (
    <>
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="min-w-0 text-[0.95rem] wrap-anywhere">
          <span className="text-soft">{folders.map((folder) => `${folder} / `)}</span>
          <span className="font-semibold">{name}</span>
        </h2>
        <div className="flex items-center gap-4 max-lg:w-full max-lg:justify-between">
          <button type="button" onClick={onBack} className={`${button} btn-quiet lg:hidden`}>Back to the list</button>
          <a href={linkOnGitHub(repo, version, path)} target="_blank" rel="noreferrer" className="text-sm font-medium link underline">Open on GitHub</a>
        </div>
      </div>
      <div tabIndex={0} role="region" aria-label="Code" className="relative min-h-0 flex-1 scrollbar-thin overflow-auto bg-background">
        {code || (
          <div className="flex flex-col items-start gap-4 p-6 leading-7 text-soft">
            {isLong ? (
              <p>This file is too long to show here ({size(bytes)}). You can open it on GitHub.</p>
            ) : !answer ? (
              <p role="status">Loading…</p>
            ) : answer.problem ? (
              <>
                <p role="alert" className="text-danger">{answer.problem}</p>
                <button type="button" onClick={() => { setAnswer(undefined); setAttempt(attempt + 1); }} className={`${button} btn-quiet`}>Try again</button>
              </>
            ) : (
              <p>This file isn&apos;t text, but for example a picture ({size(bytes)}). You can open it on GitHub.</p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
