"use client";

import { useChat } from "@ai-sdk/react";
// shortcut: "ai" also brings server code this page never uses (130 KB zipped in all), switch to "ai/ui" once we update the package
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { button, input } from "@/components/form-styles";
import { FormattedAnswer } from "@/components/markdown";
import { describeCall, type CallStats } from "@/lib/call-stats";
import { loadModels } from "../actions";

export type ChatMessage = UIMessage<CallStats>;

const textOf = (message?: ChatMessage) =>
  message?.parts.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "";

// Only the new message is sent. The server knows the rest of the chat.
const transport = new DefaultChatTransport<ChatMessage>({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ id, messages, body }) => ({ body: { ...body, chatId: id, text: textOf(messages.at(-1)) } }),
});

export function Conversation({
  id,
  keys,
  lastKeyId,
  lastModel,
  savedMessages,
}: {
  id: string;
  keys: { id: string; name: string }[];
  lastKeyId: string;
  lastModel: string;
  savedMessages: ChatMessage[];
}) {
  const [keyId, setKeyId] = useState(lastKeyId);
  const [model, setModel] = useState(lastModel);
  const [text, setText] = useState("");
  const list = useModelList(keyId);

  const { messages, sendMessage, setMessages, stop, status, error } = useChat<ChatMessage>({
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
    sendMessage({ text }, { body: { keyId, model } });
    setText("");
  }

  return (
    <div className="flex flex-1 flex-col gap-8 pt-10">
      <div role="log" aria-busy={isBusy} className="flex flex-col gap-8">
        {messages.length === 0 && <h1 className="text-3xl font-semibold tracking-tight">New chat</h1>}
        {messages.map((message, index) => (
          <article key={message.id} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-zinc-500">{message.role === "user" ? "You" : "Answer"}</h2>
            {message.role === "user" ? (
              <p className="leading-7 break-words whitespace-pre-wrap">{textOf(message)}</p>
            ) : (
              <FormattedAnswer text={textOf(message)} isStreaming={isBusy && index === messages.length - 1} />
            )}
            {message.metadata && <p className="text-sm break-words text-zinc-500">{describeCall(message.metadata)}</p>}
          </article>
        ))}
        {isBusy && !textOf(messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined) && (
          <p className="text-zinc-500">Thinking…</p>
        )}
      </div>

      <form
        method="post" // if it's sent before this code has loaded, the message must not end up in the page's address
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="sticky bottom-0 mt-auto flex flex-col gap-3 border-t border-black/10 bg-background py-4 dark:border-white/15"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Key
            <select
              value={keyId}
              onChange={(e) => {
                setKeyId(e.target.value);
                setModel(""); // another provider has other models
              }}
              className={input}
            >
              {keys.map((key) => (
                <option key={key.id} value={key.id}>{key.name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Model
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              list="models"
              autoComplete="off"
              spellCheck={false}
              placeholder={list ? "Click to choose, or type to search" : "Loading models…"}
              className={input}
            />
            <datalist id="models">
              {list?.models.map((name) => <option key={name} value={name} />)}
            </datalist>
          </label>
        </div>
        {(error || list?.problem) && (
          <p role="alert" className="text-sm break-words text-red-600 dark:text-red-400">
            {error instanceof TypeError ? "The connection was lost. Check your internet, then refresh the page to see what was saved." : (error?.message ?? list?.problem)}
          </p>
        )}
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
              placeholder="Ask anything. Shift+Enter for a new line."
              className={`${input} resize-y`}
            />
          </label>
          {isBusy ? (
            <button type="button" onClick={stop} className={`${button} border border-black/15 dark:border-white/20`}>Stop</button>
          ) : (
            <button type="submit" disabled={!text.trim()} className={`${button} bg-foreground text-background`}>Send</button>
          )}
        </div>
      </form>
    </div>
  );
}

// The models this key can use. Undefined while loading.
function useModelList(keyId: string) {
  const [loaded, setLoaded] = useState<{ keyId: string; models: string[]; problem?: string }>();
  useEffect(() => {
    let isOld = false; // another key was chosen before this list arrived
    loadModels(keyId).then((list) => {
      if (!isOld) setLoaded({ keyId, ...list });
    });
    return () => {
      isOld = true;
    };
  }, [keyId]);
  return loaded?.keyId === keyId ? loaded : undefined;
}

// Scrolls along with a growing answer, but only if you're already at the bottom, so you can read further up in peace.
function useFollowNewText(messages: ChatMessage[]) {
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
