import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { button } from "@/components/form-styles";
import { Icon } from "@/components/icons";
import { day } from "@/lib/dates";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { newChat } from "./actions";
import { ChatMenu } from "./chat-menu";

export const metadata: Metadata = { title: "Chat · ForgeSpace" };

type ChatRow = { id: string; title: string; model: string; updated_at: string; projects: { name: string } | null };

export default function Chats() {
  return (
    <div className="flex flex-col gap-8 py-10">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="title text-4xl">Chat</h1>
        <form action={newChat}>
          <button type="submit" className={`${button} btn-primary gap-2`}>
            <Icon name="add" />
            New chat
          </button>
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
  if (!chats.length) {
    return (
      <p className="rounded-2xl border border-dashed border-soft/60 px-6 py-12 text-center text-soft">
        No chats yet. Press &quot;New chat&quot; to ask your first question.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {chats.map((chat) => (
        <li key={chat.id} className="card relative flex items-center justify-between gap-4 p-5 transition-transform motion-safe:hover:-translate-y-0.5">
          <div className="min-w-0">
            <Link href={`/dashboard/chat/${chat.id}`} className="text-lg font-semibold break-words after:absolute after:inset-0 after:rounded-2xl">
              {chat.title}
            </Link>
            <p className="text-sm break-words text-soft">
              {chat.projects && `Documents of ${chat.projects.name} · `}{chat.model} · {day(chat.updated_at)}
            </p>
          </div>
          <div className="relative z-1 -mr-2"><ChatMenu id={chat.id} title={chat.title} /></div>
        </li>
      ))}
    </ul>
  );
}
