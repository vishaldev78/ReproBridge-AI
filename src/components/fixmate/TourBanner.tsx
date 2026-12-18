"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Guided Tour banner + interaction blocker
// While the tour runs, a transparent overlay absorbs stray taps so
// the scripted walkthrough cannot desync. SKIP or ESC ends it.
// ═══════════════════════════════════════════════════════════════

import { AnimatePresence, motion } from "framer-motion";
import { Clapperboard, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFixMate } from "@/lib/fixmate/store";
import { stopGuidedTour } from "@/lib/fixmate/guidedTour";
import { useTranslator } from "@/lib/fixmate/localize";

export function TourBanner() {
  const tourActive = useFixMate((s) => s.tourActive);
  const { tr } = useTranslator();

  return (
    <AnimatePresence>
      {tourActive && (
        <>
          {/* transparent tap blocker above the UI, below dialogs */}
          <div
            aria-hidden
            className="fixed inset-0 z-40 cursor-default"
            onPointerDown={(event) => event.preventDefault()}
          />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-20 left-1/2 z-[55] -translate-x-1/2"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3 rounded-full border border-cyan-400/50 bg-neutral-900/95 px-5 py-2.5 shadow-[0_0_30px_rgba(34,211,238,0.25)] backdrop-blur-md">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
              </span>
              <Clapperboard className="h-4 w-4 text-cyan-300" aria-hidden />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white">
                {tr("tour.banner")}
              </span>
              <Button
                onClick={stopGuidedTour}
                size="sm"
                variant="outline"
                className="h-8 rounded-full border-white/25 bg-neutral-950/70 px-3 text-[11px] font-semibold text-white hover:bg-neutral-800"
              >
                <X className="mr-1 h-3 w-3" aria-hidden />
                {tr("tour.skip")}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
