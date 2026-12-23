import { openKey, refuse, streamAnswer } from "@/lib/ask-model";
import { explainDbError, logDbError } from "@/lib/log";
import { chatInput } from "@/lib/validation";

export const maxDuration = 300; // seconds: the most Vercel's free plan allows

// Older messages sent along so the model remembers the chat. Even, so it always starts with a question.
// shortcut: long chats forget their beginning, summarize the older part when that starts to hurt
const REMEMBERED_MESSAGES = 40;

// The browser sends only the new message. Everything else comes from the database, so history can't be faked.
export async function POST(request: Request) {
  const input = chatInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return refuse(400, input.error.issues[0].message);
  const { chatId, keyId, model, text } = input.data;

  const access = await openKey(keyId);
  if (access instanceof Response) return access;
  const { supabase, saved } = access;

  // RLS only finds the user's own chats. A new chat simply isn't there yet.
  const [chat, history] = await Promise.all([
    supabase.from("chats").select("id").eq("id", chatId).maybeSingle(),
    supabase
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("id", { ascending: false })
      .limit(REMEMBERED_MESSAGES),
  ]);
  const loadError = chat.error ?? history.error;
  if (loadError) {
    logDbError("chat: load", loadError);
    return refuse(500, "Couldn't load this chat. Please try again.");
  }

  return streamAnswer({
    request,
    access,
    model,
    messages: [...history.data!.reverse(), { role: "user", content: text }],
    // Without an answer nothing is saved: the browser puts the question back into the text box.
    save: async (answer, call) => {
      const workspace_id = saved.workspaceId;
      const lastUsed = { api_key_id: keyId, model, updated_at: new Date().toISOString() };
      const { error: chatError } = chat.data
        ? await supabase.from("chats").update(lastUsed).eq("id", chatId)
        : await supabase.from("chats").insert({ id: chatId, workspace_id, title: text.split("\n")[0].slice(0, 60), ...lastUsed });
      const { error } = chatError
        ? { error: chatError }
        : await supabase.from("messages").insert([
            { chat_id: chatId, workspace_id, role: "user", content: text },
            { chat_id: chatId, workspace_id, role: "assistant", content: answer.slice(0, 200_000), model_call_id: call.id },
          ]);
      if (error) {
        const reason = explainDbError("chat: save", error, "Something went wrong on our side.");
        return `This answer wasn't saved and will be gone when you leave the page. Copy it if you need it. ${reason}`;
      }
    },
  });
}
