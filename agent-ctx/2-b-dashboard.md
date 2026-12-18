# Task 2-b — DashboardView (Command Dashboard)

Agent: 2-b
File created: `src/components/nightwatch/dashboard/DashboardView.tsx` (ONLY file touched)

## Summary
Implemented the "Factory Health Overview" command dashboard as a `'use client'` component exporting `DashboardView({ onNavigate }: { onNavigate: (v: ViewKey) => void })`. No other files were modified.

## Features implemented
1. **Fleet Health Overview banner** — avg health score (mean of `healthById` over `filteredEquipment`, rounded, "—" when empty) colored by classification thresholds (>=85 #22C55E, >=70 #F59E0B, >=40 #F97316, else #EF4444), "FLEET HEALTH INDEX" label, "{units} units monitored · {zones} active zones" status line, slim progress bar with classification-color glow, plus 3 stat chips (Open Incidents/Siren red, Overdue Maint./Wrench amber, High/Critical Risk/Radar orange) on `bg-[#14141f]`.
2. **Quick actions row** — grid-cols-2 lg:grid-cols-4: Report Incident→incidents, Schedule Maintenance→maintenance, Generate Handover→handover, Add Equipment→equipment; outline Buttons h-11 with purple icons and purple hover accent.
3. **Equipment statistics grid** — 6 StatCards (Total/Operational/Requires Attention/Critical/Under Maintenance/Offline) computed from `filteredEquipment`; first three navigate to equipment view.
4. **Incident + Maintenance statistics row** — two cards with 5 mini stats each; incident counts via `matchesLocation(i.equipmentId)`; maintenance counts via `effectiveStatus(m)` incl. overdue; "Manage →" ghost buttons navigate.
5. **Charts row** — Health Distribution donut (PieChart, innerRadius 55 / outerRadius 85, stroke #171722, custom flex legend, Gauge EmptyState when all zero); Incident Trend 14-day ComposedChart (Area total #A855F7 0.15 / critical+high #EF4444 0.10, styled axes/grid/tooltip, h-[220px] ResponsiveContainer); Maintenance Status donut (scheduled/in_progress/completed/overdue palette, EmptyState when zero). All tooltips use the spec'd dark purple-bordered contentStyle.
6. **Bottom row** — Critical Risk Alerts (top-6 high/critical units sorted by riskScore desc, RiskLevelBadge + name + location + first reason, score colored #F97316/#EF4444, rows navigate to intelligence, green "operation nominal" empty state, footer link) and Recent Activity (latest 12, location-aware filtering: all when location==="all", else system/handover/risk-type + equipment-type via `matchesLocation`; type-mapped icons with severity-aware incident coloring, `formatDistanceToNowStrict` relative time with `format`/`parseISO` full timestamp as title, line-clamped messages, 300px scroll area, EmptyState fallback).

## Verification
- `bunx tsc --noEmit | grep DashboardView` → **no errors (clean)**. Remaining tsc errors are other agents' files (AppShell imports of not-yet-created views) and pre-existing `examples/`, ignored per instructions.
- `bun run lint` → only error is in `src/context/AppContext.tsx` (another agent's file); DashboardView is lint-clean.
- Theme rules respected: purple #A855F7/#c084fc accents, green/amber/orange/red semantic tones, no blue/indigo, no emojis, font-mono tabular-nums for numbers, `nw-card-glow` on cards, cards via `py-0` + `p-4` CardContent for consistent padding, 44px touch targets on interactive rows/buttons, aria-labels on icon buttons/interactive rows, custom recharts imports client-side only.
