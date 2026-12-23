import type { UIMessage } from "ai";
import type { CallStats } from "./call-stats";
import type { Source } from "./citations";

// One question or answer in the browser. Answers carry the numbers of their AI call, and answers about documents their passages.
export type Message = UIMessage<CallStats, { sources: Source[] }>;

export const textOf = (message?: Message) =>
  message?.parts.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "";
