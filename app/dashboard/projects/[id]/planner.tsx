"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Dialog, useOpen } from "@/components/dialog";
import { button, input } from "@/components/form-styles";
import { Icon } from "@/components/icons";
import { AnswerProblem, ModelPicker, useModelChoice, type KeyChoice } from "@/components/model-picker";
import { textOf, type Message } from "@/lib/messages";
import { readUnfinishedPlan, type Plan } from "@/lib/plan";
import { PlanView } from "./plan-view";

const transport = new DefaultChatTransport<Message>({
  api: "/api/plan",
  prepareSendMessagesRequest: ({ messages, body }) => ({ body: { ...body, notes: textOf(messages.at(-1)) } }),
});

// The form that asks for a plan, and the plan while it's being written. `children` is the saved plan, if there is one.
export function Planner({
  projectId,
  keys,
  lastKeyId,
  lastModel,
  children,
}: {
  projectId: string;
  keys: KeyChoice[];
  lastKeyId: string;
  lastModel: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const choice = useModelChoice(lastKeyId, lastModel);
  const [notes, setNotes] = useState("");
  const dialog = useOpen();

  const { messages, sendMessage, stop, status, error } = useChat<Message>({
    transport,
    onFinish({ isAbort, isDisconnect, isError }) {
      if (isAbort || isDisconnect || isError) return;
      // The new plan is saved. Show the newest one, also if an older one was open.
      router.replace(`/dashboard/projects/${projectId}`, { scroll: false });
      router.refresh();
    },
  });
  const isBusy = status === "submitted" || status === "streaming";
  const answer = messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined;
  const plan = useUnfinishedPlan(textOf(answer));
  const isSaved = !error && answer?.metadata?.status === "ok";

  const progress = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {isBusy && <button type="button" onClick={stop} className={`${button} btn-quiet`}>Stop</button>}
      <p role="status" className="text-sm text-soft">
        {/* Leaving stops it: useChat ends the request when its page closes. */}
        {isBusy && `${plan ? "Writing your plan" : "Thinking"}… Stay on this page until it's done.`}
      </p>
    </div>
  );
  const form = (
    <form
      method="post" // if it's sent before this code has loaded, the notes must not end up in the page's address
      onSubmit={(e) => {
        e.preventDefault();
        dialog.close();
        if (!isBusy) sendMessage({ text: notes }, { body: { projectId, keyId: choice.keyId, model: choice.model } });
      }}
      className="flex flex-col gap-4"
    >
      <p className="text-sm leading-6 text-soft">
        The AI reads this project&apos;s name and description. The more you wrote there, the better the plan.
        {children && " It starts from scratch, and your earlier plans stay."}
      </p>
      <label className="flex flex-col gap-1.5 font-medium">
        <span>Anything else to consider? <span className="font-normal text-soft">(optional)</span></span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="e.g. I know a little Python. It has to run on free hosting."
          className={input}
        />
      </label>
      <ModelPicker keys={keys} choice={choice} />
      <AnswerProblem error={error} choice={choice} />
      {!isBusy && <button type="submit" className={`${button} btn-primary self-start`}>Make a plan</button>}
    </form>
  );

  const title = children ? "Make another plan" : "Make a plan";
  const isEmpty = !children && !plan && !isBusy;
  const openForm = (look: string) => (
    <button type="button" onClick={dialog.open} className={`${button} ${look} gap-2`}>
      <Icon name="add" />
      {title}
    </button>
  );

  return (
    <>
      <div className="-mb-6 flex flex-col">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="title text-2xl">Your plan</h2>
          {!isEmpty && !isBusy && openForm("btn-quiet")}
        </div>
        {progress}
        {error && <AnswerProblem error={error} choice={choice} />}
      </div>
      {isEmpty && (
        <div className="empty-box">
          <p>No plan yet. The AI turns your idea into requirements, a design and tasks.</p>
          {openForm("btn-primary")}
        </div>
      )}
      {dialog.isOpen && <Dialog title={title} onClose={dialog.close}>{form}</Dialog>}

      {plan ? (
        <section aria-busy={isBusy} className="flex flex-col gap-6">
          {!isBusy && !isSaved && (
            <p className="text-sm text-soft">
              This plan wasn&apos;t saved.{children && " Refresh the page to go back to your saved one."}
            </p>
          )}
          <PlanView plan={plan} />
        </section>
      ) : (
        children
      )}
    </>
  );
}

// Turns the half-written answer into a plan every time a piece arrives.
function useUnfinishedPlan(text: string) {
  const [read, setRead] = useState<Plan>();
  useEffect(() => {
    let isOld = false; // the next piece came before this one was read
    readUnfinishedPlan(text).then((plan) => {
      if (!isOld) setRead(plan);
    });
    return () => {
      isOld = true;
    };
  }, [text]);
  return read;
}
