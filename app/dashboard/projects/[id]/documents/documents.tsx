"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { newChat } from "@/app/dashboard/chat/actions";
import { ConfirmDialog, Dialog, useOpen } from "@/components/dialog";
import { button, input } from "@/components/form-styles";
import { Icon } from "@/components/icons";
import { Menu, MenuItem } from "@/components/menu";
import { AnswerProblem, ModelPicker, problemText, useModelChoice, type KeyChoice } from "@/components/model-picker";
import { day } from "@/lib/dates";
import { readPdf } from "@/lib/read-pdf";
import { reach } from "@/lib/use-form-action";
import { addDocument, deleteDocument } from "./actions";

// `waiting`: pieces that aren't indexed yet
export type Document = { id: string; name: string; pages: number; pieces: number; model: string; created_at: string; waiting: number };

const PACE = 3_100; // ms per request. ForgeSpace allows 20 AI requests per minute.
const MAX_WAITS = 3; // in a row, when a provider says "too many requests"
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Documents({
  projectId,
  documents,
  keys,
  lastKeyId,
  lastModel,
}: {
  projectId: string;
  documents: Document[];
  keys: KeyChoice[];
  lastKeyId?: string;
  lastModel: string;
}) {
  const [status, setStatus] = useState(""); // what's going on right now. Empty: nothing.
  const [indexing, setIndexing] = useState<string>(); // the document that's being indexed
  const [left, setLeft] = useState<Record<string, number>>({}); // newer than `waiting`, which came with the page
  const [problem, setProblem] = useState<Error>();
  const dialog = useOpen(); // the form for a new PDF

  // Every job gets a number. Stop, or leaving the page, raises the number, and then the old job ends itself.
  const job = useRef(0);
  function stop() {
    job.current++;
    setStatus("");
    setIndexing(undefined);
  }
  useEffect(
    () => () => {
      stop();
      setProblem(undefined);
    },
    [],
  );

  async function run(work: (isStopped: () => boolean) => Promise<void>) {
    const mine = ++job.current;
    const isStopped = () => job.current !== mine;
    setProblem(undefined);
    try {
      await work(isStopped);
    } catch (error) {
      if (!isStopped()) setProblem(error as Error);
    }
    if (!isStopped()) stop();
  }

  const add = (event: SubmitEvent<HTMLFormElement>, choice: { keyId: string; model: string }) => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file") as File;
    dialog.close();
    run(async (isStopped) => {
      setStatus("Opening the PDF…");
      const { pages, pieces } = await readPdf(file, (page, of) => {
        if (!isStopped()) setStatus(`Reading page ${page} of ${of}…`);
      });
      if (isStopped()) return;

      setStatus("Saving the text…");
      const saved = await reach(addDocument({ projectId, name: file.name, pages, pieces, keyId: choice.keyId, model: choice.model }));
      if (!saved.ok) throw new Error(saved.message);
      form.reset();
      if (!isStopped()) await index(saved.id!, isStopped);
    });
  };

  // Asks our server to index a few pieces at a time, until none are left.
  async function index(id: string, isStopped: () => boolean) {
    setIndexing(id);
    let waits = 0;
    while (!isStopped()) {
      setStatus("Indexing… Stay on this page until it's done.");
      const pace = sleep(PACE);
      const response = await fetch("/api/index", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      if (response.ok) {
        const answer: { left: number } = await response.json();
        setLeft((before) => ({ ...before, [id]: answer.left }));
        if (!answer.left) return;
        waits = 0;
        await pace;
        continue;
      }
      const seconds = Number(response.headers.get("Retry-After"));
      if (!seconds || waits === MAX_WAITS) throw new Error(await response.text());
      waits++;
      if (!isStopped()) setStatus("Your AI provider allows only a little per minute. Going on in a minute…");
      await sleep(seconds * 1000);
    }
  }

  const waitingIn = (doc: Document) => Math.min(left[doc.id] ?? doc.waiting, doc.waiting);

  const addForm = lastKeyId && <AddForm keys={keys} lastKeyId={lastKeyId} lastModel={lastModel} isBusy={!!status} onSubmit={add} problem={problem} />;

  const openForm = (look: string, label: string) => (
    <button
      type="button"
      onClick={() => {
        setProblem(undefined);
        dialog.open();
      }}
      className={`${button} ${look} gap-2`}
    >
      <Icon name="add" />
      {label}
    </button>
  );

  return (
    <>
      <div className="-mt-2 flex flex-wrap gap-3 empty:hidden">
        {documents.some((doc) => waitingIn(doc) < doc.pieces) && (
          <form action={newChat}>
            <input type="hidden" name="project" value={projectId} />
            <button type="submit" className={`${button} btn-primary`}>Ask your documents</button>
          </form>
        )}
        {addForm && documents.length > 0 && !status && openForm("btn-quiet", "Add another PDF")}
      </div>
      {addForm ? (
        <>
          {problem && <p role="alert" className="text-sm break-words text-danger">{problemText(problem)}</p>}
          {!documents.length && !status && (
            <div className="empty-box">
              <p>No documents yet. Add a PDF, and you can ask questions about it.</p>
              {openForm("btn-primary", "Add a PDF")}
            </div>
          )}
          {dialog.isOpen && <Dialog title="Add a PDF" onClose={dialog.close}>{addForm}</Dialog>}
        </>
      ) : (
        <div className="empty-box">
          <p>To add documents you need an AI key from Google Gemini, OpenAI or a compatible server. Gemini has a free one.</p>
          <Link href="/dashboard/keys" className={`${button} btn-primary`}>Go to AI keys</Link>
        </div>
      )}

      <div className="-my-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p role="status" className="text-sm text-soft">{status}</p>
        {status && <button type="button" onClick={stop} className={`${button} btn-quiet`}>Stop</button>}
      </div>

      {documents.length ? (
        <ul className="flex flex-col gap-3">
          {documents.map((doc) => {
            const waiting = waitingIn(doc);
            return (
              <li key={doc.id} className="card flex items-start justify-between gap-4 p-5">
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="font-semibold break-words">{doc.name}</h2>
                  <p className="text-sm break-words text-soft">
                    {doc.pages} {doc.pages === 1 ? "page" : "pages"} · {doc.model} · {day(doc.created_at)}
                  </p>
                  {waiting ? (
                    <label className="flex flex-wrap items-center gap-x-3 text-sm">
                      <progress value={doc.pieces - waiting} max={doc.pieces} className="h-2 w-40 overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent" />
                      {doc.pieces - waiting} of {doc.pieces} pieces indexed
                    </label>
                  ) : (
                    <p className="text-sm text-ok">
                      Ready: {doc.pieces === 1 ? "1 piece" : `all ${doc.pieces} pieces`} indexed
                    </p>
                  )}
                </div>
                <div className="-mr-2 flex min-h-11 items-center gap-4">
                  {waiting > 0 && !status && (
                    <button
                      type="button"
                      onClick={() => run((isStopped) => index(doc.id, isStopped))}
                      aria-label={`Continue indexing ${doc.name}`}
                      className="text-sm font-medium link underline"
                    >
                      Continue
                    </button>
                  )}
                  {indexing !== doc.id && <DocumentMenu id={doc.id} name={doc.name} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}

function AddForm({
  keys,
  lastKeyId,
  lastModel,
  isBusy,
  onSubmit,
  problem,
}: {
  keys: KeyChoice[];
  lastKeyId: string;
  lastModel: string;
  isBusy: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>, choice: { keyId: string; model: string }) => void;
  problem?: Error;
}) {
  const choice = useModelChoice(lastKeyId, lastModel, "embedding");

  return (
    <form
      method="post" // if it's sent before this code has loaded, nothing must end up in the page's address
      onSubmit={(event) => onSubmit(event, choice)}
      className="flex flex-col gap-4"
    >
      <p className="text-sm leading-6 text-soft">
        The file stays on your device: your browser reads it, and only its text is saved. The text is split into pieces, and the AI
        provider you choose turns each piece into numbers that say what it&apos;s about. That&apos;s called an embedding, and it needs
        an embedding model.
      </p>
      <label className="flex flex-col gap-1.5 font-medium">
        PDF file
        <input type="file" name="file" accept="application/pdf,.pdf" required className={input} />
      </label>
      <ModelPicker keys={keys} choice={choice} />
      <AnswerProblem error={problem} choice={choice} />
      <button type="submit" disabled={isBusy} className={`${button} self-start btn-primary`}>Add document</button>
    </form>
  );
}

function DocumentMenu({ id, name }: { id: string; name: string }) {
  const deleting = useOpen();
  return (
    <>
      <Menu label={`More for ${name}`}>
        <MenuItem icon="delete" isDanger onClick={deleting.open}>Delete document</MenuItem>
      </Menu>
      {deleting.isOpen && (
        <ConfirmDialog title={`Delete "${name}"?`} action={deleteDocument} values={{ id }} onClose={deleting.close}>
          <p>Answers you already have keep the passages they name. This can&apos;t be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
