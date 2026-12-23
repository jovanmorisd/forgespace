import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { CallStats } from "@/lib/call-stats";
import { logDbError } from "@/lib/log";
import { providers, type Provider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";
import { chatId } from "@/lib/validation";
import { Conversation, type ChatMessage } from "./conversation";

export const metadata: Metadata = { title: "Chat · ForgeSpace" };

type KeyRow = { id: string; provider: Provider; base_url: string | null; last_four: string };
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
    supabase.from("api_keys").select("id, provider, base_url, last_four").order("created_at", { ascending: false }),
    supabase.from("chats").select("id, api_key_id, model").order("updated_at", { ascending: false }).limit(100),
    supabase
      .from("messages")
      .select("id, role, content, model_calls(model, status, input_tokens, output_tokens, first_token_ms, total_ms)")
      .eq("chat_id", id.data)
      .order("id", { ascending: false })
      .limit(500),
  ]);
  const error = keys.error ?? lastChats.error ?? messages.error;
  if (error) {
    logDbError("chat: open", error);
    return <p role="alert" className="py-12 text-red-600 dark:text-red-400">Couldn&apos;t load this chat. Please refresh the page.</p>;
  }

  const keyRows = keys.data as KeyRow[];
  if (!keyRows.length) {
    return (
      <p className="py-12 leading-7">
        To chat you need an AI key. <Link href="/dashboard/keys" className="underline underline-offset-4">Connect one first</Link>, free ones work too.
      </p>
    );
  }

  // Start with what this chat used last, or else what the newest chat used.
  const last = lastChats.data!.find((chat) => chat.id === id.data) ?? lastChats.data![0];
  const lastKey = keyRows.find((key) => key.id === last?.api_key_id);

  return (
    <Conversation
      key={id.data}
      id={id.data}
      keys={keyRows.map((key) => ({
        id: key.id,
        name: `${key.base_url ? new URL(key.base_url).host : providers[key.provider]}${key.last_four && ` (ends in ${key.last_four})`}`,
      }))}
      lastKeyId={(lastKey ?? keyRows[0]).id}
      lastModel={lastKey ? last.model : ""}
      savedMessages={(messages.data as unknown as MessageRow[]).reverse().map(
        (message): ChatMessage => ({
          id: String(message.id),
          role: message.role,
          parts: [{ type: "text", text: message.content }],
          metadata: message.model_calls ?? undefined,
        }),
      )}
    />
  );
}
