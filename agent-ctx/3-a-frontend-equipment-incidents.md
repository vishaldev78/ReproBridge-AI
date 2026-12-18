# Task 3-a — EquipmentView + IncidentsView (NightWatch 2.0)

## Status: COMPLETE (tsc clean for both files, eslint clean)

## Deliverables
1. `src/components/nightwatch/equipment/EquipmentView.tsx` — `export function EquipmentView()`
2. `src/components/nightwatch/incidents/IncidentsView.tsx` — `export function IncidentsView()`

No other files were created or modified.

## EquipmentView summary
- Toolbar card: search input (Search icon, pl-9, aria-label), category + status Selects ("all" → All), purple-primary "Add Equipment" button (h-11, sm:ml-auto). Responsive flex-col sm:flex-row, selects `w-full sm:w-[160px]`.
- Summary strip: "Showing X of Y units · Z critical · W requiring attention" (counts over location-filtered registry; mono/tabular-nums).
- Registry table (Card p-0, `max-h-[560px]` scroll, sticky thead `bg-[#14141f] z-10`): EQUIPMENT (name + "manufacturer · model" sub), LOCATION, CATEGORY, STATUS badge, HEALTH (HealthScoreBar w-[110px]), RISK badge, NEXT MAINT. (mono, red + OVERDUE chip when date < today), ACTIONS (Eye/Pencil/Trash2 ghost h-8 w-8, delete red; stopPropagation wrapper).
  - Sticky-header fix: outer scroll div uses `[&_[data-slot=table-container]]:overflow-x-visible` so thead sticks vertically within the outer scroll container (the inner shadcn table-container normally captures the scrollport); horizontal scroll still works on the outer div.
  - Search matches name/model/id/manufacturer/location (AND with category+status filters).
- Add/Edit dialog (`sm:max-w-[640px]`, max-h-85vh scroll): controlled form ("" dates → null), zod `equipmentFormSchema` via `validateForm`; datalist of `locations` on Location; all selects aria-labelled; per-field `text-[11px] text-[#f87171]` errors; toast "Equipment registered"/"Equipment updated".
- Details dialog (`sm:max-w-[760px]`, Tabs on `bg-[#14141f]`): Overview (12-field dl, mono dates "MMM d, yyyy HH:mm"), Incidents (per-unit, desc by createdAt; Severity+Status badges, line-clamp-2, relative time, assigned; EmptyState small), Maintenance (effectiveStatus badge, PriorityBadge, type label, red due date when overdue, completion date, notes), Health & Risk (HealthScoreIndicator + HealthBreakdown left; risk score, reasons with AlertTriangle orange/red, recommendations with purple ArrowRight, disclaimer text-[10px]).
- Delete AlertDialog: name + computed incident/maintenance counts, destructive Remove action, toast on confirm.

## IncidentsView summary
- Toolbar: search (title/description/equipment name), 4 Selects (Severity/Status/Category/Equipment — equipment options = filteredEquipment), "Report Incident" h-11 primary. flex-col lg:flex-row, selects `w-full lg:w-[150px]`.
- Summary strip: "X incidents · Y open · Z critical".
- Table (same sticky/scroll pattern): INCIDENT (title + "{equipmentName} · reported {relative}"), CATEGORY, SEVERITY, STATUS, ASSIGNED ("—"), UPDATED (formatDistanceToNowStrict + "ago", mono), ACTIONS (Eye/Pencil/CheckCircle2-resolve only when status!=="resolved"/Trash2; stopPropagation).
  - Sort: updatedAt desc, then createdAt desc. Filters combine AND + `matchesLocation` scope.
  - Empty: SearchX "No incidents match your filters" when filters active; otherwise Siren empty state with Report action.
- Report/Edit dialog: Equipment select, Title, Description (rows=3), Category, Severity (+ helper "Drives health deductions: low 5 · medium 10 · high 20 · critical 35 points" built from SEVERITY_POINTS), Status (default "open" on create), Reported by, Assigned to (optional), Resolution notes only when status==="resolved". zod `incidentFormSchema`; normalizes `assignedTo`/`resolutionNotes` with `?? ""` (zod v4 optional string outputs must be coerced for `IncidentInput`).
- Resolve dialog: title/description with incident name, notes Textarea, Resolve (bg-primary h-11); empty notes allowed → toast description "Saved without resolution notes."
- Details dialog: equipment chip + location chip (MapPin), severity/status badges, description whitespace-pre-wrap, meta grid (reported by/assigned/created/updated/resolved at), green-bordered resolution-notes block, "EQUIPMENT SNAPSHOT" (status badge + HealthScoreBar + RiskLevelBadge).
- Delete AlertDialog: destructive Delete + toast.

## Contracts consumed (unchanged by me)
- `useApp()` fields used per view (documented in file headers); types/labels from `@/types`; `validateForm` + schemas from `@/lib/validation`; `useToast`; shared primitives/badges/HealthScoreIndicator as-is.
- Theme: dark gothic palette only (#171722/#14141f/#20202d, purple #A855F7/#c084fc, #22C55E, #F59E0B, #EF4444, #F97316, muted #94A3B8). No blue/indigo. No emojis. No framer-motion. No test code.

## Verification
- `bunx tsc --noEmit | grep -E "EquipmentView|IncidentsView"` → 0 errors (fixed initial 6 by making FieldShell `id` optional for Select-based fields).
- `bunx eslint` on both files → clean.
- dev.log tail → no errors referencing these files.

## Notes for downstream agents
- These views are not yet imported by any page/layout (task 3-a scope only). They expect `AppProvider` above them (useApp throws otherwise).
- Type-safety note for anyone calling `addEquipment/addIncident` with raw zod data: zod v4 emits `string | undefined` for `.optional()` strings; coerce with `?? null` / `?? ""` (done inside these views).
- `hasStoredData` demo seeding runs client-side; both views render fine pre-hydration (empty arrays → empty states).
