"use client";

import { deleteChat } from "./actions";

export function DeleteChatButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteChat}
      onSubmit={(e) => {
        if (!confirm(`Delete the chat "${title}"? This can't be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-sm text-red-600 underline-offset-4 hover:underline dark:text-red-400">
        Delete
      </button>
    </form>
  );
}
