import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { button } from "@/components/form-styles";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { newChat } from "./actions";
import { DeleteChatButton } from "./delete-chat";

export const metadata: Metadata = { title: "Chat · ForgeSpace" };

type ChatRow = { id: string; title: string; model: string; updated_at: string; projects: { name: string } | null };

export default function Chats() {
  return (
    <div className="flex flex-col gap-8 py-12">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="title text-4xl">Chat</h1>
        <form action={newChat}>
          <button type="submit" className={`${button} btn-primary`}>New chat</button>
        </form>
      </section>
      <Suspense fallback={<p className="text-soft">Loading your chats…</p>}>
        <ChatList />
      </Suspense>
    </div>
  );
}

async function ChatList() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("chats")
    .select("id, title, model, updated_at, projects(name)")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) {
    logDbError("chats: list", error);
    return <p role="alert" className="text-danger">Couldn&apos;t load your chats. Please refresh the page.</p>;
  }
  const chats = data as unknown as ChatRow[];
  if (!chats.length) return <p className="text-soft">No chats yet. Start your first one with the button above.</p>;

  return (
    <ul className="flex flex-col gap-3">
      {chats.map((chat) => (
        <li key={chat.id} className="card flex items-center justify-between gap-4 p-5">
          <div className="min-w-0">
            <Link href={`/dashboard/chat/${chat.id}`} className="link text-lg font-semibold break-words">
              {chat.title}
            </Link>
            <p className="text-sm break-words text-soft">
              {chat.projects && `Documents of ${chat.projects.name} · `}{chat.model} · {chat.updated_at.slice(0, 10)}
            </p>
          </div>
          <DeleteChatButton id={chat.id} title={chat.title} />
        </li>
      ))}
    </ul>
  );
}
