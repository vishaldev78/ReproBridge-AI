# Task 3-b — IntelligenceView + MaintenanceView (Work Record)

## Status: COMPLETE

## Files Created (exactly 2, no other files touched)

1. `src/components/nightwatch/intelligence/IntelligenceView.tsx`
   - `export function IntelligenceView()`, `'use client'`.
   - Sections: purple disclaimer banner (deterministic/heuristic language), controls row (search Input + risk-level Select + recurrence-window Select 7/30/90 + "{n} units assessed"), risk assessment card grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`, sorted riskScore desc, solid RiskLevelBadge for high/critical, big mono score colored by level, HealthScoreBar, "WHY THIS LEVEL" reasons with CircleAlert amber/red-for-critical, "RECOMMENDED ACTIONS" with green ArrowRight, assessed relative + date footer), EmptyState (ShieldCheck) when nothing matches.
   - Recurring Failure Detection Card: SectionHeading + window Select (same state as controls), patterns = `recurringPatterns(windowDays)` filtered by `matchesLocation`, amber pattern rows (occurrences badge, first/last/window line, recommendation), expandable "View matching incidents (n)" via simple state toggle rendering SeverityBadge + IncidentStatusBadge + title + date, EmptyState when none, bottom disclaimer line.

2. `src/components/nightwatch/maintenance/MaintenanceView.tsx`
   - `export function MaintenanceView()`, `'use client'`.
   - Sections: 5 StatCards (Total/Scheduled/In Progress/Completed/Overdue via `effectiveStatus`, tones default/purple/amber/green/red), toolbar card (search + priority/status/equipment Selects `w-full lg:w-[160px]` + "Schedule Maintenance" button `lg:ml-auto`), maintenance table in Card p-0 with `max-h-[560px] overflow-y-auto overflow-x-auto` and sticky `bg-[#14141f]` thead (TASK/PRIORITY/TECHNICIAN/DUE DATE/STATUS/ACTIONS; overdue rows first sorted by dueDate asc, red due date + "OVERDUE {n}d" chip, icon actions Eye/Pencil/CheckCircle2(green, hidden when completed)/Trash2(red) all with aria-labels), EmptyState (Wrench).
   - Dialogs: Schedule/Edit (max-h-[85vh] sm:max-w-[640px], all fields per spec, `validateForm(maintenanceFormSchema, ...)` with `text-[11px] text-[#f87171]` errors, edit keeps `completionDate` for completed tasks, toasts "Maintenance scheduled"/"Task updated"), Complete (textarea notes, `completeMaintenance(id, notes)`, toast "Maintenance completed"), Details (type chip + PriorityBadge + effective status, whitespace-pre-wrap description, meta grid, completion notes block `border-l-2 border-[#22C55E]/40 bg-[#14141f]`, UNIT SNAPSHOT with EquipmentStatusBadge + HealthScoreBar), destructive AlertDialog delete confirm.

## Verification

- `bunx tsc --noEmit | grep -E "IntelligenceView|MaintenanceView"` → **zero errors in my files** (remaining tsc output is only `examples/`, `skills/`, and AppShell.tsx missing the 4 other agents' views — not mine).
- `bunx eslint` on both files → clean, no warnings.

## API/Contract Notes For Downstream Agents

- Both views read everything from `useApp()` only; no new context fields needed.
- They render as standalone `<section>` roots with `space-y-6` / `space-y-5` — safe to drop into any tab/page shell (AppShell can import and mount them directly).
- Theme tokens used: `bg-[#171722]` cards, `#20202d` row hover, `#14141f` elevated/sticky surfaces, purple `#A855F7`/`#c084fc`, `#22C55E`/`#F59E0B`/`#F97316`/`#EF4444` semantic colors, no blue/indigo, no emojis, no framer-motion.
- Shared components consumed from `@/components/nightwatch/shared/{primitives,badges,HealthScoreIndicator}` as-is (no changes made to shared files).
