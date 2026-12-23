import type { UIMessage } from "ai";
import type { CallStats } from "./call-stats";

// One question or answer in the browser. Answers carry the numbers of their AI call.
export type Message = UIMessage<CallStats>;

export const textOf = (message?: Message) =>
  message?.parts.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "";
