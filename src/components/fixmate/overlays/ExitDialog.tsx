"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Early-exit confirmation (F06 warning path)
// Shown when the user exits with incomplete inspection steps.
// ═══════════════════════════════════════════════════════════════

import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { remainingSteps, useActiveComponents, useFixMate } from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";

export function ExitDialog() {
  const pendingExit = useFixMate((s) => s.pendingExit);
  const completedSteps = useFixMate((s) => s.completedSteps);
  const confirmExit = useFixMate((s) => s.confirmExit);
  const cancelExit = useFixMate((s) => s.cancelExit);
  const activeComponents = useActiveComponents();
  const { tr } = useTranslator();

  const remaining = remainingSteps(completedSteps, activeComponents);

  return (
    <AlertDialog open={pendingExit}>
      <AlertDialogContent className="border-red-500/40 bg-neutral-900 text-white">
        <AlertDialogTitle className="flex items-center gap-2 text-sm font-bold tracking-[0.15em] text-red-300">
          <AlertTriangle className="h-5 w-5 text-red-400" aria-hidden />
          {tr("exit.title")}
        </AlertDialogTitle>
        <AlertDialogDescription className="text-sm leading-relaxed text-white/70">
          {tr("exit.body", { n: remaining })}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={cancelExit}
            className="rounded-full border-white/20 bg-neutral-950/60 text-white hover:bg-neutral-800"
          >
            {tr("exit.continue")}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmExit}
            className="rounded-full bg-red-500 font-bold tracking-wide text-white hover:bg-red-400"
          >
            {tr("exit.viewSummary")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
