# Task 3-c — Handover / Analytics / Settings Views

## Files created (only these 3, no other files touched)

1. `src/components/nightwatch/handover/HandoverView.tsx` — `export function HandoverView()`
2. `src/components/nightwatch/analytics/AnalyticsView.tsx` — `export function AnalyticsView()`
3. `src/components/nightwatch/settings/SettingsView.tsx` — `export function SettingsView()`

All three are `'use client'` components consuming `useApp` / `useAnalytics` from `@/context/AppContext`.

## HandoverView

- Two-column layout (`grid grid-cols-1 xl:grid-cols-2 gap-5`): left = shift details form card, right = live report preview card; full-width history card below.
- Form: outgoing/incoming supervisor (required), shift start/end `datetime-local` defaults (`subHours(now,8)` → `now`), 3 optional textareas (production / safety / observations). Validation via `validateForm(handoverFormSchema, …)`, per-field errors rendered `text-[11px] text-[#f87171]`.
- Preview: `useMemo` live call to `generateHandoverReport(filteredEquipment, scoped incidents, scoped maintenance, form, riskMap)` — recomputes as the user types; sections rendered with purple headers and purple bullet dots; body is a `max-h-[560px] overflow-y-auto` scroll area. "Copy Report" uses `navigator.clipboard` with `document.execCommand("copy")` textarea fallback, toasts success/`destructive`.
- "Generate & Save Handover" validates, calls `addHandover(form)`, toasts, and marks the preview with a green "Saved HH:mm" chip.
- History: sorted `createdAt` desc, count chip, per-record copy icon button (aria "Copy handover report"), mono pre-wrap summary in `max-h-40` scroll box, `EmptyState` (FileText) when empty.

## AnalyticsView

- Period Select (7/30/90/all); `since`/`trendDays` memoized (all → `since: null`, `trendDays: 30`); `useAnalytics(since, trendDays)`.
- Totals strip: 4 StatCards (Total incidents / Open incidents / Maintenance tasks / Overdue — red tones on danger metrics).
- Charts (recharts 2.x, custom purple/red/amber/green palette only, styled Tooltip `#20202d` + purple border, grid `rgba(148,163,184,0.08)`, axes `#94a3b8` size 10, no axis/tick lines):
  - Row A: Health + Severity donuts (inner 55 / outer 85, stroke `#171722`), custom flex-wrap legends with mono counts.
  - Row B: Incident trend AreaChart (total purple fillOpacity .15, critical red .10) + category horizontal BarChart (`layout="vertical"`, YAxis width 110).
  - Row C: Maintenance status donut + Preventive/Corrective/Inspection BarChart with per-`key` `Cell` colors + Completion Rate (mono 4xl percent colored by tier, shadcn Progress with `[&>[data-slot=progress-indicator]]:bg-…` override, "X of Y tasks completed").
  - Row D: stacked BarChart `completed` (green) + `open` (purple), X labels angle -20 when > 6 equipment.
  - Row E: attention equipment shadcn Table (name / location / `HealthScoreBar` via `healthById(id)`, skip row if undefined / `RiskLevelBadge`); empty state = green "All equipment healthy" line.
- Empty-dataset rule: every all-zero chart card renders `EmptyState` ("No data for this period"; category card says "No incidents in this period").

## SettingsView

- `max-w-3xl space-y-5`. Data Management card: Export JSON (Blob download `nightwatch-backup-yyyy-MM-dd-HHmm.json`), Import JSON (hidden file input + FileReader → `importData`, success toast with counts, failure toast with `result.error`), destructive Reset Demo Data behind shadcn `AlertDialog` (destructive-styled AlertDialogAction).
- Storage Status card: 5 mono count tiles (grid-cols-2 → sm:grid-cols-5) + key registry list (6 `nightwatch_v1_*` keys from `STORAGE_KEYS` with Database icons).
- Privacy notice card (amber `border-[#F59E0B]/25 bg-[#F59E0B]/5`, ShieldAlert) and About card (wordmark + v2.0 chip, italic tagline, disclaimer, Kiroween credit).

## Verification

- `bunx tsc --noEmit | grep -E "HandoverView|AnalyticsView|SettingsView"` → zero errors for these files (remaining project errors are other agents' pending modules, e.g. EquipmentView/IncidentsView imports in AppShell).
- `bunx eslint` on the 3 files → clean.
- No framer-motion, no emojis, no blue/indigo; all icon buttons/inputs have aria-labels; all scroll areas use max-h + overflow-y-auto.
