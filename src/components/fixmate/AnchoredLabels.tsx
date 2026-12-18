"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Spatial component labels (F03)
// Labels are anchored to component regions of the scene image
// with connector lines. This is a manual selection flow — no
// automatic object recognition (PRD out-of-scope).
// ═══════════════════════════════════════════════════════════════

import { memo } from "react";
import { componentStatus, useActiveComponents, useFixMate } from "@/lib/fixmate/store";
import { resolveAnchor } from "@/lib/fixmate/scene";
import { getComponentI18n } from "@/lib/fixmate/localize";
import { cn } from "@/lib/utils";
import { COMPONENT_ICONS, DEFAULT_ICON } from "./icons";
import { StatusDot } from "./shared";

function AnchoredLabelsInner() {
  const completedSteps = useFixMate((s) => s.completedSteps);
  const selectedComponentId = useFixMate((s) => s.selectedComponentId);
  const selectComponent = useFixMate((s) => s.selectComponent);
  const customAnchors = useFixMate((s) => s.customAnchors);
  const lang = useFixMate((s) => s.lang);
  const components = useActiveComponents();

  // Demo/template anchors by default; user-placed anchors when the
  // scene photo has its parts pointed out manually.
  const anchors = components.map((component) => ({
    component,
    anchor: resolveAnchor(component, customAnchors),
  }));

  return (
    <div className="absolute inset-0">
      {/* connector lines */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        {anchors.map(({ component, anchor }) => (
          <line
            key={component.id}
            x1={anchor.labelX}
            y1={anchor.labelY}
            x2={anchor.pointX}
            y2={anchor.pointY}
            stroke="rgba(255,255,255,0.3)"
            strokeWidth={1}
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>

      {/* target dots on the physical object */}
      {anchors.map(({ component, anchor }) => (
        <span
          key={`dot-${component.id}`}
          aria-hidden
          className={cn(
            "absolute block h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
            selectedComponentId === component.id ? "bg-cyan-300" : "bg-white/70",
          )}
          style={{ left: `${anchor.pointX}%`, top: `${anchor.pointY}%` }}
        />
      ))}

      {/* spatial label chips */}
      {anchors.map(({ component, anchor }) => {
        const Icon = COMPONENT_ICONS[component.id] ?? DEFAULT_ICON;
        const status = componentStatus(completedSteps, component);
        const selected = selectedComponentId === component.id;
        const displayName = component.generic
          ? component.name
          : (getComponentI18n(lang, component.id)?.name ?? component.name);
        return (
          <button
            key={`label-${component.id}`}
            type="button"
            onClick={() => selectComponent(component.id)}
            aria-label={`Inspect ${displayName}`}
            className={cn(
              "absolute flex max-w-[46vw] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-all sm:max-w-none",
              selected
                ? "border-cyan-300 bg-cyan-400/25 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.45)]"
                : "border-white/15 bg-neutral-950/70 text-white/85 hover:border-cyan-400/50 hover:text-cyan-200",
            )}
            style={{ left: `${anchor.labelX}%`, top: `${anchor.labelY}%` }}
          >
            <Icon className="h-3 w-3 shrink-0" />
            <span className="truncate">{displayName}</span>
            <StatusDot status={status} />
          </button>
        );
      })}
    </div>
  );
}

export const AnchoredLabels = memo(AnchoredLabelsInner);
