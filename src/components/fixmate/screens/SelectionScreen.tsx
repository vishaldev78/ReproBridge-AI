"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 2: INSPECTION MODE (F02)
// Demo object / live camera + manual placement flow (no automatic
// recognition).
// ═══════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { Crosshair, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFixMate } from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";
import { SceneViewport } from "../SceneViewport";
import { Chip } from "../shared";

export function SelectionScreen() {
  const confirmAnchor = useFixMate((s) => s.confirmAnchor);
  const sceneSource = useFixMate((s) => s.sceneSource);
  const { tr } = useTranslator();

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <SceneViewport scanning>
          <div className="absolute inset-x-0 top-4 flex justify-center px-12">
            <Chip tone="cyan">
              <ScanLine className="h-3 w-3" aria-hidden />
              {sceneSource === "upload"
                ? tr("selection.targetChipCustom")
                : tr("selection.targetChip")}
            </Chip>
          </div>
        </SceneViewport>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 text-center"
      >
        <h1 className="text-2xl font-bold tracking-[0.25em] text-white sm:text-3xl">
          {tr("selection.title")}
        </h1>
        <p className="text-sm leading-relaxed text-white/70">{tr("selection.body")}</p>
        <Button
          onClick={confirmAnchor}
          className="h-12 rounded-full bg-cyan-500 px-8 text-sm font-bold tracking-[0.15em] text-neutral-950 shadow-[0_0_30px_rgba(34,211,238,0.3)] hover:bg-cyan-400"
        >
          <Crosshair className="mr-2 h-4 w-4" aria-hidden />
          {tr("selection.anchorBtn")}
        </Button>
        <p className="text-[11px] uppercase tracking-wide text-white/40">
          {tr("selection.anchorNote")}
        </p>
      </motion.div>
    </section>
  );
}
