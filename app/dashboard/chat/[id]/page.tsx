import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { button } from "@/components/form-styles";
import type { CallStats } from "@/lib/call-stats";
import type { Source } from "@/lib/citations";
import { logDbError } from "@/lib/log";
import type { Message } from "@/lib/messages";
import { listKeys } from "@/lib/saved-keys";
import { requireUser } from "@/lib/supabase/server";
import { chatId, projectId } from "@/lib/validation";
import { Conversation } from "./conversation";

export const metadata: Metadata = { title: "Chat · ForgeSpace" };

type Props = PageProps<"/dashboard/chat/[id]">;
type MessageRow = { id: number; role: "user" | "assistant"; content: string; sources: Source[] | null; model_calls: CallStats | null };

export default function ChatPage(props: Props) {
  return (
    <Suspense fallback={<p className="py-12 text-soft">Loading this chat…</p>}>
      <LoadedChat {...props} />
    </Suspense>
  );
}

async function LoadedChat({ params, searchParams }: Props) {
  const id = chatId.safeParse((await params).id);
  if (!id.success) notFound();
  // A new chat isn't saved yet, so its address says which project's documents it's about.
  const newFor = projectId.safeParse((await searchParams).project);
  const { supabase } = await requireUser();

  const [keys, chat, newestChat, newProject, messages] = await Promise.all([
    listKeys(supabase),
    supabase.from("chats").select("api_key_id, model, projects(id, name)").eq("id", id.data).maybeSingle(),
    supabase.from("chats").select("api_key_id, model").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    newFor.success ? supabase.from("projects").select("id, name").eq("id", newFor.data).maybeSingle() : { data: null, error: null },
    supabase
      .from("messages")
      .select("id, role, content, sources, model_calls(model, status, input_tokens, output_tokens, first_token_ms, total_ms)")
      .eq("chat_id", id.data)
      .order("id", { ascending: false })
      .limit(500),
  ]);
  const error = chat.error ?? newestChat.error ?? newProject.error ?? messages.error;
  if (error) logDbError("chat: open", error);
  if (error || !keys) {
    return <p role="alert" className="py-12 text-danger">Couldn&apos;t load this chat. Please refresh the page.</p>;
  }

  if (!keys.length) {
    return (
      <div className="empty-box my-10">
        <p>To chat you need an AI key. Free ones work too.</p>
        <Link href="/dashboard/keys" className={`${button} btn-primary`}>Go to AI keys</Link>
      </div>
    );
  }

  // Start with what this chat used last, or else what the newest chat used.
  const last = chat.data ?? newestChat.data;
  const lastKey = keys.find((key) => key.id === last?.api_key_id);
  const project = (chat.data ? chat.data.projects : newProject.data) as { id: string; name: string } | null;
  if (newFor.success && !project && !chat.data) notFound();

  return (
    <Conversation
      key={id.data}
      id={id.data}
      keys={keys}
      lastKeyId={(lastKey ?? keys[0]).id}
      lastModel={lastKey ? last!.model : ""}
      project={project}
      savedMessages={(messages.data as unknown as MessageRow[]).reverse().map(
        (message): Message => ({
          id: String(message.id),
          role: message.role,
          parts: [...(message.sources ? [{ type: "data-sources" as const, data: message.sources }] : []), { type: "text", text: message.content }],
          metadata: message.model_calls ?? undefined,
        }),
      )}
    />
  );
}
