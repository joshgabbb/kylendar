"use client";

import { useEffect } from "react";

interface ShortcutHandlers {
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onFocusSearch: () => void;
  onQuickAdd?: () => void;
}

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
}

/** Global calendar shortcuts: ←/→ change period, T = today, / focuses search, N = quick add. Disabled while typing in a field. */
export function useKeyboardShortcuts({ onPrev, onNext, onToday, onFocusSearch, onQuickAdd }: ShortcutHandlers) {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case "ArrowLeft":
          onPrev();
          break;
        case "ArrowRight":
          onNext();
          break;
        case "t":
        case "T":
          onToday();
          break;
        case "/":
          e.preventDefault();
          onFocusSearch();
          break;
        case "n":
        case "N":
          onQuickAdd?.();
          break;
      }
    }

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onPrev, onNext, onToday, onFocusSearch, onQuickAdd]);
}
