"use client";

import { useRef } from "react";
import { toast } from "sonner";

const UNDO_WINDOW_MS = 5000;

interface UndoableDeleteParams {
  id: string;
  label: string;
  onRemoveLocal: () => void;
  onRestoreLocal: () => void;
  onCommit: () => Promise<void>;
}

/**
 * Standard "undo delete" pattern used across the app (tasks, schedule
 * blocks, budget categories, expenses): the item disappears from the UI
 * immediately, but the actual DELETE request is held for UNDO_WINDOW_MS.
 * Clicking Undo in the toast cancels the pending request and restores the
 * item — no server-side "trash" or soft-delete needed, since the row was
 * never actually removed until the window closes.
 */
export function useUndoableDelete() {
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  function deleteWithUndo({ id, label, onRemoveLocal, onRestoreLocal, onCommit }: UndoableDeleteParams) {
    onRemoveLocal();

    const timer = setTimeout(async () => {
      timers.current.delete(id);
      try {
        await onCommit();
      } catch {
        toast.error("Couldn't delete — restoring it.");
        onRestoreLocal();
      }
    }, UNDO_WINDOW_MS);

    timers.current.set(id, timer);

    toast(label, {
      action: {
        label: "Undo",
        onClick: () => {
          const pending = timers.current.get(id);
          if (pending) {
            clearTimeout(pending);
            timers.current.delete(id);
            onRestoreLocal();
          }
        },
      },
      duration: UNDO_WINDOW_MS,
    });
  }

  return { deleteWithUndo };
}
