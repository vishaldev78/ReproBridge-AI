"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 6: SAFETY ALERT overlay (F06)
// Amber = user-reported concern. Red = warning state.
// User-reported states only — never an automatic AI diagnosis.
// ═══════════════════════════════════════════════════════════════

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFixMate } from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";
import { speak } from "@/hooks/use-voice";
import { cn } from "@/lib/utils";

export function SafetyOverlay() {
  const alert = useFixMate((s) => s.alert);
  const voiceEnabled = useFixMate((s) => s.voiceEnabled);
  const dismissAlert = useFixMate((s) => s.dismissAlert);
  const { tr } = useTranslator();

  // Speak the alert aloud when voice guidance is enabled.
  useEffect(() => {
    if (alert && voiceEnabled) {
      speak(`${alert.title}. ${alert.message}`, useFixMate.getState().lang);
    }
  }, [alert, voiceEnabled]);

  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          role="alertdialog"
          aria-label={alert.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            initial={{ scale: 0.95, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 10 }}
            transition={{ duration: 0.25 }}
            className={cn(
              "w-full max-w-md rounded-2xl border bg-neutral-900/95 p-6 shadow-2xl",
              alert.level === "caution" ? "border-amber-400/60" : "border-red-500/60",
            )}
          >
            <div className="flex items-center gap-3">
              <AlertTriangle
                className={cn(
                  "h-6 w-6 shrink-0",
                  alert.level === "caution" ? "text-amber-400" : "text-red-400",
                )}
                aria-hidden
              />
              <h2
                className={cn(
                  "text-sm font-bold tracking-[0.15em]",
                  alert.level === "caution" ? "text-amber-300" : "text-red-300",
                )}
              >
                {alert.title}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-white/75">{alert.message}</p>
            <Button
              onClick={dismissAlert}
              className={cn(
                "mt-5 h-11 w-full rounded-full text-xs font-bold tracking-[0.15em]",
                alert.level === "caution"
                  ? "bg-amber-400 text-neutral-950 hover:bg-amber-300"
                  : "bg-red-500 text-white hover:bg-red-400",
              )}
            >
              {tr("safety.acknowledge")}
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
