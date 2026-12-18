"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Top HUD bar (glasses status chrome)
// v1.1: adds camera, voice-guidance and EN/HI language toggles.
// ═══════════════════════════════════════════════════════════════

import { memo } from "react";
import {
  BatteryMedium,
  Languages,
  ScanLine,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
} from "lucide-react";
import { useFixMate } from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";
import { stopSpeaking } from "@/hooks/use-voice";
import { Chip } from "./shared";

function StateChip() {
  const appState = useFixMate((s) => s.appState);
  const { tr } = useTranslator();
  return (
    <Chip tone="cyan">
      <ScanLine className="h-3 w-3" aria-hidden />
      {tr(`state.${appState}`)}
    </Chip>
  );
}

function CameraToggle() {
  const cameraMode = useFixMate((s) => s.cameraMode);
  const setCameraMode = useFixMate((s) => s.setCameraMode);
  const { tr } = useTranslator();
  const live = cameraMode === "live";

  return (
    <button
      type="button"
      onClick={() => setCameraMode(live ? "demo" : "live")}
      aria-pressed={live}
      aria-label={live ? tr("camera.disable") : tr("camera.enable")}
      title={live ? tr("camera.disable") : tr("camera.enable")}
      className={
        "flex h-8 w-8 items-center justify-center rounded-lg border transition-all " +
        (live
          ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-300"
          : "border-white/20 bg-neutral-950/70 text-white/60 hover:border-cyan-400/50 hover:text-cyan-200")
      }
    >
      {live ? (
        <Video className="h-4 w-4" aria-hidden />
      ) : (
        <VideoOff className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}

function VoiceToggle() {
  const voiceEnabled = useFixMate((s) => s.voiceEnabled);
  const toggleVoice = useFixMate((s) => s.toggleVoice);
  const { tr } = useTranslator();

  return (
    <button
      type="button"
      onClick={() => {
        if (voiceEnabled) stopSpeaking();
        toggleVoice();
      }}
      aria-pressed={voiceEnabled}
      aria-label={voiceEnabled ? tr("voice.off") : tr("voice.on")}
      title={voiceEnabled ? tr("voice.off") : tr("voice.on")}
      className={
        "flex h-8 w-8 items-center justify-center rounded-lg border transition-all " +
        (voiceEnabled
          ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-300"
          : "border-white/20 bg-neutral-950/70 text-white/60 hover:border-cyan-400/50 hover:text-cyan-200")
      }
    >
      {voiceEnabled ? (
        <Volume2 className="h-4 w-4" aria-hidden />
      ) : (
        <VolumeX className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}

function LangToggle() {
  const lang = useFixMate((s) => s.lang);
  const setLang = useFixMate((s) => s.setLang);

  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      aria-label="Switch language / भाषा बदलें"
      title="English / हिन्दी"
      className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-neutral-950/70 px-2.5 text-[11px] font-bold tracking-wide text-white/70 transition-all hover:border-cyan-400/50 hover:text-cyan-200"
    >
      <Languages className="h-3.5 w-3.5 text-cyan-300/80" aria-hidden />
      {lang === "en" ? "EN" : "हिं"}
    </button>
  );
}

function HudTopInner() {
  const sessionId = useFixMate((s) => s.sessionId);
  const { tr } = useTranslator();

  return (
    <header className="flex w-full items-center justify-between gap-3 px-4 pt-4 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/40 bg-neutral-900/80 shadow-[0_0_16px_rgba(34,211,238,0.2)]">
          <Wrench className="h-4 w-4 text-cyan-300" aria-hidden />
        </span>
        <span className="text-xs font-semibold tracking-[0.35em] text-white">
          AR FIXMATE
        </span>
        <StateChip />
      </div>
      <div className="flex items-center gap-2">
        <Chip className="hidden lg:inline-flex">{tr("hud.session", { id: sessionId })}</Chip>
        <CameraToggle />
        <VoiceToggle />
        <LangToggle />
        <div className="hidden items-center gap-2 text-white/60 sm:flex">
          <Wifi className="h-3.5 w-3.5 text-cyan-300/80" aria-hidden />
          <BatteryMedium className="h-4 w-4" aria-hidden />
        </div>
      </div>
    </header>
  );
}

export const HudTop = memo(HudTopInner);
