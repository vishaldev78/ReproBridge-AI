"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 5: INSPECTION CHECKLIST (F05/F06/F07)
// Step navigation, completion, concern reporting, progress.
// v1.1: bilingual copy, optional voice guidance (reads each step
// aloud when enabled) and keyboard shortcuts (← → Enter R).
// ═══════════════════════════════════════════════════════════════

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Keyboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  componentProgress,
  overallProgress,
  useActiveComponents,
  useFixMate,
} from "@/lib/fixmate/store";
import { useLocalizedComponent, useTranslator } from "@/lib/fixmate/localize";
import { speak } from "@/hooks/use-voice";
import { COMPONENT_ICONS, DEFAULT_ICON } from "../icons";
import { SceneViewport } from "../SceneViewport";
import { Chip, GlassPanel } from "../shared";

function ProgressBar({
  done,
  total,
  tone,
}: {
  done: number;
  total: number;
  tone: "cyan" | "green";
}) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full rounded-full bg-white/10"
    >
      <div
        className={
          tone === "cyan"
            ? "h-full rounded-full bg-cyan-400 transition-all duration-300"
            : "h-full rounded-full bg-emerald-400 transition-all duration-300"
        }
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function ChecklistScreen() {
  const selectedComponentId = useFixMate((s) => s.selectedComponentId);
  const currentStepIndex = useFixMate((s) => s.currentStepIndex);
  const completedSteps = useFixMate((s) => s.completedSteps);
  const concernDraftOpen = useFixMate((s) => s.concernDraftOpen);
  const voiceEnabled = useFixMate((s) => s.voiceEnabled);
  const nextStep = useFixMate((s) => s.nextStep);
  const prevStep = useFixMate((s) => s.prevStep);
  const markComplete = useFixMate((s) => s.markComplete);
  const openConcernDraft = useFixMate((s) => s.openConcernDraft);
  const cancelConcernDraft = useFixMate((s) => s.cancelConcernDraft);
  const submitConcern = useFixMate((s) => s.submitConcern);
  const requestExit = useFixMate((s) => s.requestExit);
  const backToExplorer = useFixMate((s) => s.backToExplorer);
  const activeComponents = useActiveComponents();
  const { tr } = useTranslator();

  const [note, setNote] = useState("");

  const component = useLocalizedComponent(selectedComponentId);

  // Voice guidance: read the current step aloud when it changes.
  useEffect(() => {
    if (!voiceEnabled || !component) return;
    const step = component.inspectionSteps[currentStepIndex];
    if (step && !completedSteps[step.id]) {
      speak(`${component.name}. ${step.title}`, useFixMate.getState().lang);
    }
  }, [voiceEnabled, component, currentStepIndex, completedSteps]);

  if (!component) {
    // TRD §8 — no component selected: show selection guidance
    return (
      <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
        <p className="text-sm leading-relaxed text-white/70">{tr("checklist.noSelection")}</p>
        <Button
          variant="outline"
          onClick={backToExplorer}
          className="border-white/20 bg-neutral-900/70 text-white hover:bg-neutral-800"
        >
          {tr("details.backToExplorer")}
        </Button>
      </section>
    );
  }

  const steps = component.inspectionSteps;
  const safeIndex = Math.min(currentStepIndex, steps.length - 1);
  const step = steps[safeIndex];
  const stepDone = Boolean(completedSteps[step.id]);
  const progress = componentProgress(completedSteps, component);
  const overall = overallProgress(completedSteps, activeComponents);
  const allDone = progress.done === progress.total;
  const Icon = COMPONENT_ICONS[component.id] ?? DEFAULT_ICON;

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <SceneViewport highlightId={component.id} className="hidden md:block" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.35 }}
      >
        <GlassPanel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-neutral-950/70">
                <Icon className="h-4 w-4 text-cyan-300" aria-hidden />
              </span>
              <h1 className="text-base font-bold tracking-[0.15em] text-white sm:text-lg">
                {component.name.toUpperCase()}
              </h1>
            </div>
            <Chip tone="cyan">
              {tr("checklist.step", { i: safeIndex + 1, n: steps.length })}
            </Chip>
          </div>

          {allDone ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <CircleCheck className="h-12 w-12 text-emerald-400" aria-hidden />
              <p className="text-lg font-bold tracking-[0.15em] text-white">
                {tr("checklist.completeTitle")}
              </p>
              <p className="max-w-md text-sm leading-relaxed text-white/60">
                {tr("checklist.completeBody", { name: component.name, n: steps.length })}
              </p>
              <Button
                onClick={backToExplorer}
                className="h-11 rounded-full bg-cyan-500 px-6 text-xs font-bold tracking-[0.15em] text-neutral-950 hover:bg-cyan-400"
              >
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
                {tr("details.backToExplorer")}
              </Button>
            </div>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.p
                  key={`${component.id}-${safeIndex}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="mt-5 text-xl font-medium leading-snug text-white sm:text-2xl"
                >
                  {step.title}
                </motion.p>
              </AnimatePresence>

              {/* primary controls */}
              <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={safeIndex === 0}
                  className="h-11 rounded-full border-white/20 bg-neutral-950/60 px-5 text-xs font-semibold tracking-wide text-white hover:bg-neutral-800"
                >
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden />
                  {tr("checklist.prev")}
                </Button>
                {stepDone ? (
                  <Button
                    variant="outline"
                    disabled
                    className="h-11 rounded-full border-emerald-400/50 bg-emerald-400/10 px-6 text-xs font-bold tracking-wide text-emerald-300"
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden />
                    {tr("checklist.completed")}
                  </Button>
                ) : (
                  <Button
                    onClick={markComplete}
                    className="h-11 rounded-full bg-emerald-500 px-6 text-xs font-bold tracking-wide text-neutral-950 hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden />
                    {tr("checklist.markComplete")}
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={nextStep}
                  disabled={safeIndex === steps.length - 1}
                  className="h-11 rounded-full border-white/20 bg-neutral-950/60 px-5 text-xs font-semibold tracking-wide text-white hover:bg-neutral-800"
                >
                  {tr("checklist.next")}
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden />
                </Button>
              </div>

              {/* secondary controls */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  onClick={openConcernDraft}
                  className="h-9 rounded-full border-amber-400/50 bg-transparent px-4 text-[11px] font-semibold tracking-wide text-amber-300 hover:bg-amber-400/10"
                >
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  {tr("checklist.reportConcern")}
                </Button>
                <Button
                  variant="ghost"
                  onClick={requestExit}
                  className="h-9 rounded-full px-4 text-[11px] font-semibold tracking-wide text-white/50 hover:bg-white/5 hover:text-white"
                >
                  {tr("checklist.exit")}
                </Button>
                <span className="ml-auto hidden items-center gap-1.5 text-[10px] text-white/30 lg:inline-flex">
                  <Keyboard className="h-3.5 w-3.5" aria-hidden />
                  ← → · Enter · R
                </span>
              </div>

              {/* concern draft */}
              <AnimatePresence>
                {concernDraftOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/5 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                        {tr("checklist.concernTitle", { name: component.name })}
                      </p>
                      <Textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder={tr("checklist.concernPlaceholder")}
                        rows={3}
                        className="mt-2 border-white/15 bg-neutral-950/60 text-sm text-white placeholder:text-white/30"
                      />
                      <div className="mt-3 flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          onClick={cancelConcernDraft}
                          className="h-9 rounded-full px-4 text-[11px] font-semibold text-white/60 hover:bg-white/5 hover:text-white"
                        >
                          {tr("checklist.cancel")}
                        </Button>
                        <Button
                          onClick={() => {
                            submitConcern(note);
                            setNote("");
                          }}
                          disabled={!note.trim()}
                          className="h-9 rounded-full bg-amber-400 px-4 text-[11px] font-bold tracking-wide text-neutral-950 hover:bg-amber-300"
                        >
                          {tr("checklist.confirmConcern")}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* progress */}
              <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-white/50">
                    <span>{tr("checklist.overall")}</span>
                    <span className="text-cyan-300">
                      {overall.done}/{overall.total}
                    </span>
                  </div>
                  <ProgressBar done={overall.done} total={overall.total} tone="cyan" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-white/50">
                    <span>{tr("checklist.thisComponent")}</span>
                    <span className="text-emerald-300">
                      {progress.done}/{progress.total}
                    </span>
                  </div>
                  <ProgressBar done={progress.done} total={progress.total} tone="green" />
                </div>
              </div>
            </>
          )}
        </GlassPanel>
      </motion.div>
    </section>
  );
}
