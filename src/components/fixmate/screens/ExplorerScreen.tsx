"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — STATE 3: COMPONENT EXPLORER (F03)
// Spatial labels anchored to the scene + quick-select chips.
// ═══════════════════════════════════════════════════════════════

import { motion } from "framer-motion";
import {
  componentStatus,
  overallProgress,
  useActiveComponents,
  useFixMate,
} from "@/lib/fixmate/store";
import { useTranslator, componentName } from "@/lib/fixmate/localize";
import { AnchoredLabels } from "../AnchoredLabels";
import { SceneViewport } from "../SceneViewport";
import { Chip, ComponentChip } from "../shared";

export function ExplorerScreen() {
  const completedSteps = useFixMate((s) => s.completedSteps);
  const selectComponent = useFixMate((s) => s.selectComponent);
  const components = useActiveComponents();
  const lang = useFixMate((s) => s.lang);
  const { tr } = useTranslator();

  const overall = overallProgress(completedSteps, components);
  const componentsDone = components.filter(
    (c) => componentStatus(completedSteps, c) === "done",
  ).length;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <SceneViewport>
          {/* Spatial labels on wider screens; mobile uses quick-select chips */}
          <div className="absolute inset-0 hidden sm:block">
            <AnchoredLabels />
          </div>
        </SceneViewport>
      </motion.div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-white/60">{tr("explorer.hint")}</p>
        <div className="flex flex-wrap gap-2">
          <Chip tone="cyan">{tr("explorer.stepsChip", { done: overall.done, total: overall.total })}</Chip>
          <Chip tone="green">
            {tr("explorer.componentsChip", { done: componentsDone, total: components.length })}
          </Chip>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {components.map((component) => (
          <ComponentChip
            key={component.id}
            component={component}
            componentName={componentName(lang, component)}
            completedSteps={completedSteps}
            onSelect={() => selectComponent(component.id)}
          />
        ))}
      </div>
    </section>
  );
}
