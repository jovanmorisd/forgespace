"use client";

import { useChat } from "@ai-sdk/react";
// shortcut: "ai" also brings server code this page never uses (130 KB zipped in all), switch to "ai/ui" once we update the package
import { DefaultChatTransport } from "ai";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { button, input } from "@/components/form-styles";
import { FormattedAnswer } from "@/components/markdown";
import { AnswerProblem, ModelPicker, useModelChoice, type KeyChoice } from "@/components/model-picker";
import { describeCall } from "@/lib/call-stats";
import { citedIn } from "@/lib/citations";
import { textOf, type Message } from "@/lib/messages";

// Only the new message is sent. The server knows the rest of the chat.
const transport = new DefaultChatTransport<Message>({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ id, messages, body }) => ({ body: { ...body, chatId: id, text: textOf(messages.at(-1)) } }),
});

export function Conversation({
  id,
  keys,
  lastKeyId,
  lastModel,
  project,
  savedMessages,
}: {
  id: string;
  keys: KeyChoice[];
  lastKeyId: string;
  lastModel: string;
  project: { id: string; name: string } | null; // set: questions are about this project's documents
  savedMessages: Message[];
}) {
  const choice = useModelChoice(lastKeyId, lastModel);
  const [text, setText] = useState("");

  const { messages, sendMessage, setMessages, stop, status, error } = useChat<Message>({
    id,
    messages: savedMessages,
    transport,
    onFinish({ messages }) {
      // No answer came: nothing was saved, so give the question back instead of leaving it hanging.
      const question = messages.findLastIndex((message) => message.role === "user");
      if (textOf(messages[question + 1]).trim()) return;
      setText((typed) => typed || textOf(messages[question]));
      setMessages(messages.slice(0, question));
    },
  });
  const isBusy = status === "submitted" || status === "streaming";
  useFollowNewText(messages);

  function send() {
    if (isBusy || !text.trim()) return;
    sendMessage({ text }, { body: { keyId: choice.keyId, model: choice.model, projectId: project?.id } });
    setText("");
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 pt-10">
      {project && (
        <Link href={`/dashboard/projects/${project.id}/documents`} className="self-start text-sm break-words link underline">
          ← Documents of {project.name}
        </Link>
      )}
      <div role="log" aria-busy={isBusy} className="flex flex-col gap-8">
        {messages.length === 0 && <h1 className="title text-4xl">{project ? "Ask your documents" : "New chat"}</h1>}
        {messages.length === 0 && project && (
          <p className="-mt-4 max-w-2xl leading-7 text-soft">
            Answers name the page they come from. Click a number like [1] to read that passage and check the answer yourself, because AI
            makes mistakes. For each question, the model sees only the few passages that fit best, not the whole document.
          </p>
        )}
        {messages.map((message, index) => (
          <article key={message.id} className={`flex min-w-0 flex-col gap-2 ${message.role === "user" ? "card max-w-[85%] self-end px-5 py-4" : ""}`}>
            <h2 className="text-sm font-semibold text-soft">{message.role === "user" ? "You" : "Answer"}</h2>
            {message.role === "user" ? (
              <p className="leading-7 break-words whitespace-pre-wrap">{textOf(message)}</p>
            ) : (
              <Answer message={message} isStreaming={isBusy && index === messages.length - 1} />
            )}
            {message.metadata && <p className="text-sm break-words text-soft">{describeCall(message.metadata)}</p>}
          </article>
        ))}
        {isBusy && !textOf(messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined) && (
          <p className="text-soft">{project ? "Searching and thinking…" : "Thinking…"}</p>
        )}
      </div>

      <form
        method="post" // if it's sent before this code has loaded, the message must not end up in the page's address
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="sticky bottom-0 mt-auto flex flex-col gap-3 border-t border-line bg-background/90 py-4 backdrop-blur-md"
      >
        <ModelPicker keys={keys} choice={choice} />
        <AnswerProblem error={error} choice={choice} />
        <div className="flex items-end gap-3">
          <label className="flex-1">
            <span className="sr-only">Your message</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Enter sends, Shift+Enter makes a new line. isComposing: Enter also confirms words in some keyboards.
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                send();
              }}
              rows={2}
              maxLength={32_000}
              placeholder={project ? "Ask about your documents. Shift+Enter for a new line." : "Ask anything. Shift+Enter for a new line."}
              className={`${input} resize-y`}
            />
          </label>
          {isBusy ? (
            <button type="button" onClick={stop} className={`${button} btn-quiet`}>Stop</button>
          ) : (
            <button type="submit" disabled={!text.trim()} className={`${button} btn-primary`}>Send</button>
          )}
        </div>
      </form>
    </div>
  );
}

// An answer, and if it's about documents the passages it names.
function Answer({ message, isStreaming }: { message: Message; isStreaming: boolean }) {
  const text = textOf(message);
  const sources = message.parts.find((part) => part.type === "data-sources")?.data;
  if (!sources) return <FormattedAnswer text={text} isStreaming={isStreaming} />;

  const cited = citedIn(text, sources);
  const idOf = (number: number) => `source-${message.id}-${number}`;
  return (
    <>
      <FormattedAnswer text={text} isStreaming={isStreaming} linkTo={(number) => (cited.some((source) => source.number === number) ? idOf(number) : undefined)} />
      {cited.map((source) => (
        <details key={source.number} id={idOf(source.number)} className="card scroll-mt-24 px-4 py-3 text-sm">
          <summary className="cursor-pointer break-words">
            [{source.number}] {source.name}, page {source.page}
          </summary>
          <p className="mt-2 leading-6 break-words whitespace-pre-wrap text-soft">{source.text}</p>
        </details>
      ))}
      {!cited.length && !isStreaming && text && (
        <p className="text-sm text-soft">This answer names no page, so you can&apos;t check it here.</p>
      )}
    </>
  );
}

// Scrolls along with a growing answer, but only if you're already at the bottom, so you can read further up in peace.
function useFollowNewText(messages: Message[]) {
  const isAtEnd = useRef(true);
  useEffect(() => {
    const check = () => {
      isAtEnd.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;
    };
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  useEffect(() => {
    if (isAtEnd.current) window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [messages]);
}
