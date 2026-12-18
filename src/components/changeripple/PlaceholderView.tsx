"use client";

import type { ViewConfig } from "./shell";

/**
 * Honest placeholder for modules that ship in later phases.
 * Shows the concrete scope and target phase — never mock data,
 * never a fake success state.
 */
export function PlaceholderView({ view }: { view: ViewConfig }) {
  const Icon = view.icon;
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#101828] p-6">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-300"
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              {view.label}
            </h2>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-slate-400">
              Phase {view.phase} scope
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">{view.purpose}</p>
          <ul className="mt-4 space-y-2">
            {view.bullets.map((bullet) => (
              <li key={bullet} className="flex gap-2 text-sm text-slate-400">
                <span
                  aria-hidden="true"
                  className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-slate-600"
                />
                {bullet}
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-white/[0.06] pt-4 text-xs leading-5 text-slate-500">
            Not implemented in Phase 1. This panel intentionally shows no
            placeholder data — Phase 1 delivers the Forge foundation,
            entities, dashboard and the working local harness only.
          </p>
        </div>
      </div>
    </div>
  );
}
