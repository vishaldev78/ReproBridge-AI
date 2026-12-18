"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Voice announcer + aria-live bridge
// Speaks store announcements through SpeechSynthesis when voice
// guidance is enabled, and mirrors them into a visually hidden
// aria-live region for screen readers.
// ═══════════════════════════════════════════════════════════════

import { useEffect } from "react";
import { useFixMate } from "@/lib/fixmate/store";
import { speak, stopSpeaking } from "@/hooks/use-voice";

export function VoiceAnnouncer() {
  const announcement = useFixMate((s) => s.announcement);
  const voiceEnabled = useFixMate((s) => s.voiceEnabled);
  const lang = useFixMate((s) => s.lang);
  const clearAnnouncement = useFixMate((s) => s.clearAnnouncement);

  useEffect(() => {
    if (!announcement) return;
    if (voiceEnabled) {
      speak(announcement, lang);
    }
    clearAnnouncement();
  }, [announcement, voiceEnabled, lang, clearAnnouncement]);

  useEffect(() => {
    if (!voiceEnabled) stopSpeaking();
    return () => stopSpeaking();
  }, [voiceEnabled]);

  return (
    <div aria-live="polite" role="status" className="sr-only">
      {announcement}
    </div>
  );
}
