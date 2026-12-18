"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 1: WELCOME (F01)
// v1.1: adds the Guided Tour (Judge Mode) auto-walkthrough button
// and bilingual copy.
// ═══════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Clapperboard, MonitorPlay, Play, Wrench, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TEMPLATE_IDS } from "@/lib/fixmate/data";
import { useFixMate } from "@/lib/fixmate/store";
import { startGuidedTour } from "@/lib/fixmate/guidedTour";
import { useTranslator } from "@/lib/fixmate/localize";
import { Chip } from "../shared";

export function WelcomeScreen() {
  const startInspection = useFixMate((s) => s.startInspection);
  const { tr } = useTranslator();
  const [explainerOpen, setExplainerOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Try to autoplay when the modal opens (silently ignore browser blocking).
  useEffect(() => {
    if (!explainerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExplainerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    videoRef.current?.play().catch(() => undefined);
    return () => {
      window.removeEventListener("keydown", onKey);
      videoRef.current?.pause();
    };
  }, [explainerOpen]);

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative"
      >
        <span
          aria-hidden
          className="absolute inset-0 -m-3 animate-pulse rounded-3xl border border-cyan-400/30"
        />
        <span className="flex h-24 w-24 items-center justify-center rounded-3xl border border-cyan-400/40 bg-neutral-900/80 shadow-[0_0_60px_rgba(34,211,238,0.25)]">
          <Wrench className="h-10 w-10 text-cyan-300" aria-hidden />
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="space-y-3"
      >
        <h1 className="text-4xl font-bold tracking-[0.3em] text-white sm:text-6xl">
          AR FIXMATE
        </h1>
        <p className="text-base tracking-wide text-cyan-300/90 sm:text-lg">
          {tr("app.tagline")}
        </p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-white/60">
          {tr("app.description")}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="flex flex-col items-center gap-3"
      >
        <Button
          onClick={startInspection}
          className="h-14 rounded-full bg-cyan-500 px-10 text-sm font-bold tracking-[0.2em] text-neutral-950 shadow-[0_0_35px_rgba(34,211,238,0.35)] hover:bg-cyan-400"
        >
          <Play className="mr-2 h-4 w-4" aria-hidden />
          {tr("welcome.start")}
        </Button>
        <Button
          onClick={startGuidedTour}
          variant="outline"
          className="h-11 rounded-full border-cyan-400/40 bg-neutral-950/60 px-7 text-[11px] font-semibold tracking-[0.15em] text-cyan-200 hover:bg-cyan-400/10"
        >
          <Clapperboard className="mr-2 h-4 w-4" aria-hidden />
          {tr("welcome.tour")}
          <span className="ml-2 hidden text-[10px] font-normal normal-case tracking-normal text-white/40 sm:inline">
            {tr("welcome.tourHint")}
          </span>
        </Button>
        <Button
          onClick={() => setExplainerOpen(true)}
          variant="outline"
          aria-haspopup="dialog"
          className="h-11 rounded-full border-cyan-400/40 bg-neutral-950/60 px-7 text-[11px] font-semibold tracking-[0.15em] text-cyan-200 hover:bg-cyan-400/10"
        >
          <MonitorPlay className="mr-2 h-4 w-4" aria-hidden />
          {tr("welcome.explainer")}
          <span className="ml-2 hidden text-[10px] font-normal normal-case tracking-normal text-white/40 sm:inline">
            {tr("welcome.explainerHint")}
          </span>
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.5 }}
        className="flex flex-wrap items-center justify-center gap-2"
      >
        <Chip tone="neutral">{tr("welcome.chips.templates", { n: TEMPLATE_IDS.length })}</Chip>
        <Chip tone="neutral">{tr("welcome.chips.custom")}</Chip>
        <Chip tone="neutral">{tr("welcome.chips.safety")}</Chip>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="text-[11px] uppercase tracking-[0.25em] text-white/35"
      >
        {tr("welcome.footer")}
      </motion.p>

      {explainerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-950/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tr("explainer.title")}
          onClick={() => setExplainerOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.95, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            className="relative w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-3 text-center text-[11px] uppercase tracking-[0.25em] text-cyan-300/80">
              {tr("explainer.title")}
            </p>
            <video
              ref={videoRef}
              src="/fixmate-explainer.mp4"
              controls
              playsInline
              preload="metadata"
              className="max-h-[80vh] w-full rounded-2xl border border-cyan-400/30 bg-black shadow-[0_0_60px_rgba(34,211,238,0.15)]"
            />
            <Button
              onClick={() => setExplainerOpen(false)}
              variant="outline"
              aria-label={tr("explainer.close")}
              className="absolute -right-2 -top-2 h-9 w-9 rounded-full border-cyan-400/40 bg-neutral-950 p-0 text-cyan-200 hover:bg-cyan-400/10 sm:-right-4 sm:-top-4"
            >
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </motion.div>
        </motion.div>
      )}
    </section>
  );
}
