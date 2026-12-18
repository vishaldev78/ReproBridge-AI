"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 4: COMPONENT DETAILS (F04)
// Name, purpose, description, inspection preview, safety info.
// ═══════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import { ClipboardList, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { componentProgress, useFixMate } from "@/lib/fixmate/store";
import { useLocalizedComponent, useTranslator } from "@/lib/fixmate/localize";
import { COMPONENT_ICONS, DEFAULT_ICON } from "../icons";
import { SceneViewport } from "../SceneViewport";
import { Chip, GlassPanel, SafetyBadge, StatusChip } from "../shared";

export function DetailsScreen() {
  const selectedComponentId = useFixMate((s) => s.selectedComponentId);
  const completedSteps = useFixMate((s) => s.completedSteps);
  const backToExplorer = useFixMate((s) => s.backToExplorer);
  const startChecklist = useFixMate((s) => s.startChecklist);
  const { tr } = useTranslator();

  const component = useLocalizedComponent(selectedComponentId);

  if (!component) {
    // TRD §8 — no component selected: show selection guidance
    return (
      <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
        <p className="text-sm leading-relaxed text-white/70">{tr("details.noSelection")}</p>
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

  const Icon = COMPONENT_ICONS[component.id] ?? DEFAULT_ICON;
  const progress = componentProgress(completedSteps, component);
  const status =
    progress.done === 0
      ? ("untouched" as const)
      : progress.done === progress.total
        ? ("done" as const)
        : ("partial" as const);

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <SceneViewport highlightId={component.id} className="max-w-4xl" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.35 }}
      >
        <GlassPanel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-neutral-950/70">
                <Icon className="h-5 w-5 text-cyan-300" aria-hidden />
              </span>
              <h1 className="text-xl font-bold tracking-[0.15em] text-white sm:text-2xl">
                {component.name.toUpperCase()}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SafetyBadge level={component.safetyLevel} />
              <StatusChip status={status} />
            </div>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
                  {tr("details.purpose")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/85">
                  {component.purpose}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
                  {tr("details.description")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/70">
                  {component.description}
                </p>
              </div>
              <div
                className={
                  component.safetyLevel === "caution"
                    ? "rounded-xl border-l-4 border-amber-400/70 bg-amber-400/5 p-3"
                    : "rounded-xl border-l-4 border-white/25 bg-white/5 p-3"
                }
              >
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300/90">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                  {tr("details.safety")}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-white/75">
                  {component.safetyInfo}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
                  {tr("details.checklistHeading", { n: component.inspectionSteps.length })}
                </p>
                <ol className="mt-2 space-y-2">
                  {component.inspectionSteps.map((step, index) => {
                    const stepDone = Boolean(completedSteps[step.id]);
                    return (
                      <li
                        key={step.id}
                        className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-neutral-950/50 px-3 py-2 text-sm text-white/80"
                      >
                        <span
                          className={
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold " +
                            (stepDone
                              ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-300"
                              : "border-cyan-400/40 text-cyan-300")
                          }
                        >
                          {stepDone ? "✓" : index + 1}
                        </span>
                        <span className={stepDone ? "text-white/50 line-through" : undefined}>
                          {step.title}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={startChecklist}
                  className="h-11 rounded-full bg-cyan-500 px-6 text-xs font-bold tracking-[0.15em] text-neutral-950 hover:bg-cyan-400"
                >
                  <ClipboardList className="mr-2 h-4 w-4" aria-hidden />
                  {tr("details.start")}
                </Button>
                <Button
                  variant="outline"
                  onClick={backToExplorer}
                  className="h-11 rounded-full border-white/20 bg-neutral-950/60 px-6 text-xs font-semibold tracking-[0.15em] text-white hover:bg-neutral-800"
                >
                  {tr("details.back")}
                </Button>
              </div>
            </div>
          </div>
        </GlassPanel>
      </motion.div>
    </section>
  );
}
