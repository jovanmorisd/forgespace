import { openKey, refuse, streamAnswer } from "@/lib/ask-model";
import { citedIn, withoutMarks, type Source } from "@/lib/citations";
import { documentInstructions, documentRequest } from "@/lib/document-prompt";
import { explainDbError, logDbError } from "@/lib/log";
import { searchDocuments } from "@/lib/search-documents";
import { chatInput } from "@/lib/validation";

export const maxDuration = 300; // seconds: the most Vercel's free plan allows

// Older messages sent along so the model remembers the chat. Even, so it always starts with a question.
// shortcut: long chats forget their beginning, summarize the older part when that starts to hurt
const REMEMBERED_MESSAGES = 40;

// A cut can go through the middle of an emoji, and the database refuses half an emoji. toWellFormed() repairs that.
const cut = (text: string, length: number) => text.slice(0, length).toWellFormed();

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
    supabase.from("chats").select("project_id").eq("id", chatId).maybeSingle(),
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

  const earlier = history.data!.reverse();

  // A chat about a project's documents first looks for passages that could hold the answer.
  const projectId: string | null = chat.data ? chat.data.project_id : (input.data.projectId ?? null);
  let sources: Source[] | undefined;
  if (projectId) {
    // "And how often?" means little without the question before it, so we also search for both together.
    const before = earlier.findLast((message) => message.role === "user")?.content;
    const query = cut(text, 1500); // embedding models read only so much
    const found = await searchDocuments(supabase, projectId, before ? [query, `${cut(before, 500)}\n${query}`] : [query], keyId);
    if (found instanceof Response) return found;
    sources = found;
  }

  return streamAnswer({
    request,
    access,
    model,
    instructions: sources && documentInstructions,
    messages: [
      ...(sources ? earlier.map(({ role, content }) => ({ role, content: withoutMarks(content) })) : earlier),
      { role: "user", content: sources ? documentRequest(sources, text) : text },
    ],
    sources,
    // Without an answer nothing is saved: the browser puts the question back into the text box.
    save: async (answer, call) => {
      const workspace_id = saved.workspaceId;
      const lastUsed = { api_key_id: keyId, model, updated_at: new Date().toISOString() };
      const { error: chatError } = chat.data
        ? await supabase.from("chats").update(lastUsed).eq("id", chatId)
        : await supabase.from("chats").insert({ id: chatId, workspace_id, project_id: projectId, title: cut(text.split("\n")[0], 60), ...lastUsed });
      const { error } = chatError
        ? { error: chatError }
        : await supabase.from("messages").insert([
            { chat_id: chatId, workspace_id, role: "user", content: text },
            { chat_id: chatId, workspace_id, role: "assistant", content: cut(answer, 200_000), model_call_id: call.id, sources: sources && citedIn(answer, sources) },
          ]);
      if (error) {
        const reason = explainDbError("chat: save", error, "Something went wrong on our side.");
        return `This answer wasn't saved and will be gone when you leave the page. Copy it if you need it. ${reason}`;
      }
    },
  });
}
