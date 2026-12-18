# Task 2-a — Layout & Shell Agent — Work Record

## Files created (exactly 5, no other files touched)

1. `src/components/nightwatch/layout/view-nav.ts`
   - Exports `NAV_ITEMS: NavItem[]` (`{ key: ViewKey; label: string; icon: LucideIcon; description: string }`) and the `NavItem` interface.
   - 8 entries in mission order: dashboard=LayoutDashboard, equipment=Cpu, incidents=AlertTriangle, intelligence=Radar, maintenance=Wrench, handover=ArrowLeftRight, analytics=BarChart3, settings=Settings. Labels per spec; descriptions reuse the VIEW_SUBTITLES copy.

2. `src/components/nightwatch/layout/AppSidebar.tsx`
   - `AppSidebar({ activeView, onNavigate })` — desktop `aside`: `sticky top-0 h-screen w-60 shrink-0`, `bg-[#101019]`, `border-r border-border/60`, `hidden lg:flex flex-col`.
   - Also exports reusable pieces so the mobile sheet nav in AppShell renders IDENTICAL markup/styles:
     - `AppBrand` — purple rounded square (`bg-[#A855F7]/15 border-[#A855F7]/30`) + Eye icon `text-[#c084fc]`, "NIGHTWATCH" wordmark + v2.0 chip, "INDUSTRIAL COMMAND" subtitle (`tracking-[0.3em]`).
     - `SidebarNavList` — NAV_ITEMS buttons: `min-h-[44px] w-full rounded-lg px-3 py-2.5 flex items-center gap-3 text-sm`, icon `h-4 w-4`. Active: `bg-[#A855F7]/10 text-[#c084fc] border-l-2 border-[#A855F7] shadow-[inset_0_0_18px_rgba(168,85,247,0.06)]` + `aria-current="page"`; inactive: `text-muted-foreground hover:bg-[#1c1c2a] hover:text-foreground` (inactive gets `border-transparent` so accent bar causes zero layout shift). Nav wrapped in `<nav aria-label="Primary navigation">` with `overflow-y-auto`.
     - `SystemStatusCard` — `mt-auto` status card: green pulsing dot (animate-ping + solid, #22C55E) + "SYSTEM ONLINE" mono, "LOCAL STORAGE ACTIVE", `{equipment.length} UNITS MONITORED` via `useApp()`.

3. `src/components/nightwatch/layout/AppHeader.tsx`
   - `AppHeader({ view, onNavigate, onOpenMobileNav })` — `<header>` `sticky top-0 z-40 h-16` `bg-[#101019]/90 backdrop-blur border-b border-border/60 px-4 md:px-6`.
   - Left: hamburger (`lg:hidden`, ghost/icon, `aria-label="Open navigation"`) + `VIEW_TITLES[view]` h1 + `VIEW_SUBTITLES[view]` subtitle (`hidden md:block`).
   - Right:
     a) Factory Select bound to `selectedLocation`/`setSelectedLocation`; "all" = "All Facilities" + one item per `locations`; trigger `w-[150px] md:w-[180px] bg-[#171722] border-border/60` with Factory icon; `aria-label="Factory location filter"`.
     b) Date chip (`hidden md:flex`, bordered, bg-[#14141f]): CalendarDays + `format(new Date(), "EEE, MMM d yyyy")` in a `<time>`.
     c) Notifications Popover (controlled): badge count = open critical/high incidents matching location + `isMaintenanceOverdue` tasks matching location (memoized, newest first); badge hidden at 0; `PopoverContent` `w-80 max-h-80 overflow-y-auto rounded-lg border-border/60 bg-[#171722] p-2` align=end; header "ACTIVE ALERTS" (`text-[#c084fc] tracking-widest`) + count; rows (Siren red / AlertTriangle #F97316 / Wrench red) navigate to incidents/maintenance and close the popover; relative times via `formatDistanceToNowStrict(parseISO(...), { addSuffix: true })` with an isValid guard; empty state = green dot + "No active alerts. Operation nominal."
     d) Avatar fallback "OP" (`bg-[#A855F7]/15 text-[#c084fc] border-[#A855F7]/30`), `aria-label="Operator profile"`.

4. `src/components/nightwatch/layout/StatusFooter.tsx`
   - `StatusFooter()` — `<footer>` `mt-auto` + exact mission classes incl. `pb-[calc(0.625rem+env(safe-area-inset-bottom))]`.
   - Left mono version line (NIGHTWATCH in #c084fc), middle storage notice (ShieldCheck, hidden sm:flex), right: Activity icon + `{filteredEquipment.length} units · {openCount} open incidents` (open = status !== "resolved" && matchesLocation) + `·` + 30s-interval clock `format(clock, "HH:mm")` with `aria-label="System clock"`.

5. `src/components/nightwatch/layout/AppShell.tsx`
   - `AppShell()` — `useApp()` `hydrated`; `view` state (default "dashboard"); `mobileNavOpen` state.
   - Boot screen while `!hydrated`: full-screen `nw-grid-bg`, pulsing glowing Eye tile, `nw-text-glow` "NIGHTWATCH" (`tracking-[0.4em]`), "INITIALIZING COMMAND CENTER", thin animated progress bar. Prevents SSR/localStorage mismatch.
   - Active layout exactly per spec (`flex min-h-screen bg-background nw-grid-bg nw-scanline`, sidebar, header, `<main>` with `key={view}` wrapper, StatusFooter). Extra: `window.scrollTo(top)` on view change.
   - `renderView()` switch wires all 8 views; only DashboardView gets `{ onNavigate }` per contract.
   - Mobile nav: controlled Sheet, `SheetContent side="left" w-64 bg-[#101019] border-r border-border/60 p-0` containing AppBrand + SidebarNavList + SystemStatusCard; navigating closes the sheet; includes `SheetTitle sr-only` for Radix a11y.

## Verification

- `bunx tsc --noEmit` filtered to `^src/components/nightwatch/layout`: ONLY the 8 expected TS2307 "Cannot find module '@/components/nightwatch/{view}/…View'" errors inside AppShell — these are the view files other agents are building in parallel (mission says ignore). ZERO other errors in my 5 files; no errors elsewhere reference my files.
- `bunx eslint src/components/nightwatch/layout/` — clean (no warnings).
- No dev server run; no files outside the 5-file list modified; no framer-motion; no emojis; no blue/indigo; clock interval is 30s (spec-compliant).

## Notes for other agents

- Import shared layout pieces if needed: `NAV_ITEMS` from `.../layout/view-nav`; `AppBrand` / `SidebarNavList` / `SystemStatusCard` from `.../layout/AppSidebar` (all exported, typed, client-safe).
- Views are rendered with NO props except `DashboardView({ onNavigate: (v: ViewKey) => void })`. `onNavigate` switches views and scrolls to top — use it for deep links from dashboard cards.
- The header factory filter (`matchesLocation`) is already applied to footer counters and the alerts popover; views should apply `matchesLocation` to their own lists for consistency.
