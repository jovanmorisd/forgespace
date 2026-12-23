import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { CallStats } from "@/lib/call-stats";
import { logDbError } from "@/lib/log";
import type { Message } from "@/lib/messages";
import { listKeys } from "@/lib/saved-keys";
import { requireUser } from "@/lib/supabase/server";
import { chatId } from "@/lib/validation";
import { Conversation } from "./conversation";

export const metadata: Metadata = { title: "Chat · ForgeSpace" };

type MessageRow = { id: number; role: "user" | "assistant"; content: string; model_calls: CallStats | null };

export default function ChatPage({ params }: PageProps<"/dashboard/chat/[id]">) {
  return (
    <Suspense fallback={<p className="py-12 text-zinc-500">Loading this chat…</p>}>
      <LoadedChat params={params} />
    </Suspense>
  );
}

async function LoadedChat({ params }: Pick<PageProps<"/dashboard/chat/[id]">, "params">) {
  const id = chatId.safeParse((await params).id);
  if (!id.success) notFound();
  const { supabase } = await requireUser();

  const [keys, lastChats, messages] = await Promise.all([
    listKeys(supabase),
    supabase.from("chats").select("id, api_key_id, model").order("updated_at", { ascending: false }).limit(100),
    supabase
      .from("messages")
      .select("id, role, content, model_calls(model, status, input_tokens, output_tokens, first_token_ms, total_ms)")
      .eq("chat_id", id.data)
      .order("id", { ascending: false })
      .limit(500),
  ]);
  const error = lastChats.error ?? messages.error;
  if (error) logDbError("chat: open", error);
  if (error || !keys) {
    return <p role="alert" className="py-12 text-red-600 dark:text-red-400">Couldn&apos;t load this chat. Please refresh the page.</p>;
  }

  if (!keys.length) {
    return (
      <p className="py-12 leading-7">
        To chat you need an AI key. <Link href="/dashboard/keys" className="underline underline-offset-4">Connect one first</Link>, free ones work too.
      </p>
    );
  }

  // Start with what this chat used last, or else what the newest chat used.
  const last = lastChats.data!.find((chat) => chat.id === id.data) ?? lastChats.data![0];
  const lastKey = keys.find((key) => key.id === last?.api_key_id);

  return (
    <Conversation
      key={id.data}
      id={id.data}
      keys={keys}
      lastKeyId={(lastKey ?? keys[0]).id}
      lastModel={lastKey ? last.model : ""}
      savedMessages={(messages.data as unknown as MessageRow[]).reverse().map(
        (message): Message => ({
          id: String(message.id),
          role: message.role,
          parts: [{ type: "text", text: message.content }],
          metadata: message.model_calls ?? undefined,
        }),
      )}
    />
  );
}
