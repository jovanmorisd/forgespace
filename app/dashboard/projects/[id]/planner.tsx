"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { button, input } from "@/components/form-styles";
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

  return (
    <>
      <details open={!children} className="rounded-2xl border border-black/10 p-5 dark:border-white/15">
        <summary className="cursor-pointer font-semibold">{children ? "Make another plan" : "Make a plan"}</summary>
        <form
          method="post" // if it's sent before this code has loaded, the notes must not end up in the page's address
          onSubmit={(e) => {
            e.preventDefault();
            if (!isBusy) sendMessage({ text: notes }, { body: { projectId, keyId: choice.keyId, model: choice.model } });
          }}
          className="mt-4 flex flex-col gap-3"
        >
          <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            The AI reads this project&apos;s name and description. The more you wrote there, the better the plan.
            {children && " It starts from scratch, and your earlier plans stay."}
          </p>
          <label className="flex flex-col gap-1 text-sm">
            <span>Anything else to consider? <span className="text-zinc-500">(optional)</span></span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={2}
              placeholder="e.g. I know a little Python. It has to run on free hosting."
              className={input}
            />
          </label>
          <ModelPicker keys={keys} choice={choice} />
          <AnswerProblem error={error} choice={choice} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {isBusy ? (
              <button type="button" onClick={stop} className={`${button} border border-black/15 dark:border-white/20`}>Stop</button>
            ) : (
              <button type="submit" className={`${button} bg-foreground text-background`}>Make a plan</button>
            )}
            <p role="status" className="text-sm text-zinc-500">
              {/* Leaving stops it: useChat ends the request when its page closes. */}
              {isBusy && `${plan ? "Writing your plan" : "Thinking"}… Stay on this page until it's done.`}
            </p>
          </div>
        </form>
      </details>

      {plan ? (
        <section aria-busy={isBusy} className="flex flex-col gap-6">
          {!isBusy && !isSaved && (
            <p className="text-sm text-zinc-500">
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
