# ChangeRipple AI — Forge Custom UI frontend

React 18 + TypeScript + Tailwind (webpack) single-page bundle for the ChangeRipple AI
Atlassian Forge app. This is the Custom UI resource consumed by the Forge app's global
page (Codegeist 2026 prototype, Phase 1).

## Build

```bash
cd frontend
bun install
bun run build     # webpack --mode production
bun run dev       # webpack --mode development --watch
```

Build output lands in `../static/changeripple/dist/` (`index.html` + `bundle.js`),
which is the path the Forge manifest must point at as the custom UI resource.

## Runtime contract

The UI talks to the Forge backend exclusively through `invoke()` from `@forge/bridge`:

- `getDashboardMetrics` — returns `{ metrics: DashboardMetrics }` (see `src/types.ts`)
- `getChanges` — returns `ChangeRow[]`

There are no hardcoded metric values and no mock data. While resolvers are pending the
UI shows skeleton placeholders; if `invoke()` rejects or returns a payload that does not
match the contract, an honest error banner (with Retry) is rendered instead.

## Running standalone

This bundle cannot run meaningfully in a plain browser outside Forge: `@forge/bridge`
requires the Forge app host and its defined resolvers. Opening `dist/index.html` directly
will render the error state, not data. To develop against real data, deploy the Forge app
(`forge deploy`) and view the global page inside Jira.

## Layout

- `src/App.tsx` — Command Center dashboard: sidebar nav (only Overview enabled in Phase 1), header, metrics grid, trend bars, status breakdown, recent changes table, activity feed
- `src/components/` — MetricCard, StatusPill, TrendBars, ActivityFeed, EmptyState, inline SVG icons
- `src/lib/format.ts` — relative time / date formatting helpers (plain JS, no deps)
- `src/types.ts` — shared response contracts mirrored from the backend resolvers
