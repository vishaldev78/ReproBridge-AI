"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Voice guidance (hands-free announcements)
// Uses the browser's built-in SpeechSynthesis engine — no network
// calls, no cloud TTS. Gracefully no-ops when unsupported.
// ═══════════════════════════════════════════════════════════════

import type { Lang } from "@/lib/fixmate/i18n";

function speechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

/** Speak one utterance, canceling any current speech. */
export function speak(text: string, lang: Lang): void {
  if (!text.trim() || !speechSupported()) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;
    synth.speak(utterance);
  } catch {
    // Speech can fail in headless/embedded contexts — never crash the app.
  }
}

export function stopSpeaking(): void {
  if (!speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
