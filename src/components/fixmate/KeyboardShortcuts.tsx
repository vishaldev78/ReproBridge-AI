"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Keyboard shortcuts
//   ESC        → stop guided tour / dismiss safety overlay
//   ← / →      → previous / next checklist step
//   Enter      → mark current step complete
//   R          → open concern draft (checklist only)
// Shortcuts are ignored while typing in inputs/textareas.
// ═══════════════════════════════════════════════════════════════

import { useEffect } from "react";
import { useFixMate } from "@/lib/fixmate/store";
import { stopGuidedTour } from "@/lib/fixmate/guidedTour";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  );
}

export function KeyboardShortcuts() {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const state = useFixMate.getState();

      if (event.key === "Escape") {
        if (state.tourActive) {
          stopGuidedTour();
          return;
        }
        if (state.alert) {
          state.dismissAlert();
          return;
        }
        if (state.concernDraftOpen) {
          state.cancelConcernDraft();
          return;
        }
        return;
      }

      if (state.tourActive || state.alert || state.pendingExit) return;
      if (state.appState !== "checklist") return;
      if (isTypingTarget(event.target)) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        state.prevStep();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        state.nextStep();
      } else if (event.key === "Enter") {
        event.preventDefault();
        state.markComplete();
      } else if (event.key.toLowerCase() === "r") {
        event.preventDefault();
        state.openConcernDraft();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return null;
}
