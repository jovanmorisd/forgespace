"use client";

import { ConfirmDialog, useOpen } from "@/components/dialog";
import { Menu, MenuItem } from "@/components/menu";
import { deleteChat } from "./actions";

export function ChatMenu({ id, title }: { id: string; title: string }) {
  const deleting = useOpen();
  return (
    <>
      <Menu label={`More for ${title}`}>
        <MenuItem icon="delete" isDanger onClick={deleting.open}>Delete chat</MenuItem>
      </Menu>
      {deleting.isOpen && (
        <ConfirmDialog title="Delete this chat?" action={deleteChat} values={{ id }} onClose={deleting.close}>
          <p className="break-words">&quot;{title}&quot; and all its answers will be gone. This can&apos;t be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
