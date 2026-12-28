"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { CodeView } from "@/components/code-view";
import { button } from "@/components/form-styles";
import { Menu, MenuItem } from "@/components/menu";
import { ResultMessage } from "@/components/result-message";
import type { ActionResult } from "@/lib/action-result";
import { linkOnGitHub, listFiles, readFile, type CodeFile, type Listing } from "@/lib/github";
import { reach } from "@/lib/use-form-action";
import { disconnectCode } from "./actions";
import { FileList } from "./file-list";

const LONGEST = 200_000; // bytes. Longer files are almost never written by people, and would make the page slow.
const size = (bytes: number) => (bytes < 1_000_000 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

// The files of a public GitHub project. The browser gets them from GitHub itself, so our server never sees them.
export function Code({ projectId, name, repo, back }: { projectId: string; name: string; repo: string; back: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ attempt: number; listing?: Listing; problem?: string }>();
  const [result, setResult] = useState<ActionResult>();
  const [, startLeaving] = useTransition();
  const wanted = useSearchParams().get("file"); // the open file stands in the address, so Back and refreshing work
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
    window.history.pushState(null, "", `?${new URLSearchParams({ file: path })}`);
    if (!matchMedia("(width >= 64rem)").matches) shown.current?.scrollIntoView(); // on a phone the code is below the list
  }

  function disconnect() {
    const form = new FormData();
    form.set("id", projectId);
    startLeaving(async () => {
      const result = await reach(disconnectCode(form));
      startLeaving(() => setResult(result)); // when it worked, the page shows the form for a new link instead
    });
  }

  return (
    <div data-wide className="flex flex-1 flex-col gap-6 py-8">
      <section className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          {back}
          <h1 className="title text-4xl break-words">Code of {name}</h1>
          <p className="leading-7 break-words text-soft">
            <a href={`https://github.com/${repo}`} target="_blank" rel="noreferrer" className="link underline">{repo}</a> on GitHub
            {listing && `, ${listing.files.length.toLocaleString("en")} ${listing.files.length === 1 ? "file" : "files"}`}
          </p>
        </div>
        <Menu label="More for this code">
          <MenuItem icon="again" onClick={() => setAttempt(attempt + 1)}>Read it again</MenuItem>
          <MenuItem icon="close" onClick={disconnect}>Disconnect</MenuItem>
        </Menu>
      </section>
      <div className="flex flex-col gap-2 empty:hidden">
        {isReading && <p role="status" className="text-sm text-soft">Reading the list of files from GitHub…</p>}
        {!isReading && problem && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p role="alert" className="text-sm text-danger">{problem}</p>
            <button type="button" onClick={() => setAttempt(attempt + 1)} className={`${button} btn-quiet`}>Try again</button>
          </div>
        )}
        <ResultMessage result={result} />
        {listing?.isCutOff && <p className="text-sm text-soft">This project is so big that GitHub only lists a part of its files.</p>}
      </div>
      {listing && (
        <div className="grid min-w-0 gap-5 lg:h-[max(32rem,calc(100dvh-19rem))] lg:grid-cols-[21rem_minmax(0,1fr)]">
          <section ref={list} aria-label="Files" className="card flex min-h-0 min-w-0 scroll-mt-4 flex-col overflow-hidden">
            <FileList files={listing.files} current={file?.path} onOpen={open} />
          </section>
          <section ref={shown} aria-label={file ? `The file ${file.path}` : "The file"} className="card flex min-h-0 min-w-0 scroll-mt-4 flex-col overflow-hidden max-lg:h-[calc(100dvh-3rem)]">
            {file ? (
              <OpenFile key={`${listing.version} ${file.path}`} repo={repo} version={listing.version} file={file} onBack={() => list.current?.scrollIntoView()} />
            ) : (
              <p className="p-6 leading-7 text-soft">{wanted ? `There is no file called ${wanted} in this project anymore. Choose another one from the list.` : "This project has no files yet."}</p>
            )}
          </section>
        </div>
      )}
    </div>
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
