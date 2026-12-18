# Task 3-a — Forge Custom UI frontend port (ReproBridge AI)

Status: DONE — typecheck PASS (0 errors), build PASS, output verified.

## Scope executed
Ported the Next.js preview harness UI (src/components/**, views) into the
Atlassian Forge Custom UI bundle WITHOUT touching anything under
`src/**`, `prisma/**`, or root configs. All work confined to
`reprobridge-forge/frontend/` and its build output `reprobridge-forge/static/reprobridge-ui/`.

## Files created

Scaffold (authored):
- frontend/package.json — React 18.3 + Vite 6 + Tailwind 4 (@tailwindcss/vite); @forge/bridge pinned 7.5.0
- frontend/vite.config.ts — plugins [react(), tailwindcss()]; base "./"; alias @ -> ./src; outDir ../static/reprobridge-ui (emptyOutDir)
- frontend/tsconfig.json — strict, bundler resolution, jsx react-jsx, paths @/* -> ./src/*, noEmit
- frontend/index.html — dark-friendly meta, pre-paint theme bootstrap script, #root, /src/main.tsx, Inter+Geist Mono link (best-effort) + CSS var fallbacks
- frontend/.gitignore

Copied (byte-identical, verified with diff -r):
- src/components/ui/* (48 files) -> frontend/src/components/ui/
- src/components/reprobridge/* (reprobridge-app, use-hash-route, widgets, state-panel, views/ x11) -> frontend/src/reprobridge/
- src/hooks/use-mobile.ts, use-toast.ts -> frontend/src/hooks/ (required by ui/sidebar.tsx + ui/toaster.tsx)
- src/lib/utils.ts -> frontend/src/lib/utils.ts
- src/lib/reprobridge/types.ts -> frontend/src/lib/reprobridge/types.ts (views import runtime enums + zod schemas from it)
- src/app/globals.css -> frontend/src/index.css (100% identical; Tailwind 4 @theme tokens incl. --success/--warning/--danger/--surface*/sidebar-*/chart-*, @custom-variant dark)

Modified beyond copy (exactly 2 one-line edits):
- frontend/src/components/ui/sonner.tsx — `next-themes` -> `@/components/theme-provider`
- frontend/src/reprobridge/reprobridge-app.tsx — same import swap

Authored shims/entry:
- frontend/src/components/theme-provider.tsx — next-themes replacement: React-state theme, localStorage key `reprobridge-theme` (default dark), toggles `.dark` on <html>, useTheme() -> { theme, setTheme }
- frontend/src/main.tsx — ThemeProvider > ReproBridgeApp; NO extra Toaster (ReproBridgeApp already renders <Toaster position="bottom-right" richColors closeButton />)
- frontend/src/lib/reprobridge/client/api-client.ts — REAL invoke-based client (fetch-free). ApiError(code,message,details) with retryable = INTEGRATION|RATE_LIMIT|INTERNAL; api<T>() parses "/api/..." REST paths + query (empty values omitted), matches ROUTE_MAP (30 entries, method-aware, most-specific first), sends invoke(routeKey, { params, query, body }); envelope {ok:true,data}/{ok:false,error}; invoke rejection -> ApiError INTEGRATION "Could not reach the app backend. If this persists, reload the page."
- frontend/src/lib/api-client.ts — thin `export *` re-export of the canonical path

## Verification (exact commands)
1. `cd reprobridge-forge/frontend && bun install` — OK (315 pkgs; @forge/bridge@7.5.0 confirmed; trusted iframe-resizer postinstall)
2. `bun run typecheck` — PASS, zero errors (React 18.3 types + copied components compile clean)
3. `bun run build` — PASS (vite v6.4.6, 2666 modules):
   - ../static/reprobridge-ui/index.html 2.18 kB
   - assets/index-DCQqARzl.css 107.68 kB
   - assets/index-D4jcjrkT.js 30.04 kB
   - assets/index-B802dxPd.js 1,124.67 kB (single warning: chunk >500 kB — informational only)
4. index.html asset paths RELATIVE: `src="./assets/index-B802dxPd.js"`, `href="./assets/index-DCQqARzl.css"`
5. Offline route-contract check (esbuild bundle w/ invoke stub, 30 cases): ALL PASS — every REST call site in the 11 views maps to the exact routeKey/params/body contract; `method` never sent; retryable flags correct.

## Deviations from spec (all necessary, none behavioral)
1. EXTRA DEPS beyond the listed set (required by the byte-identical ui/ + views copies): all @radix-ui packages used by ui/, class-variance-authority, cmdk, embla-carousel-react, input-otp, react-day-picker, react-hook-form, react-resizable-panels, vaul, recharts (analytics view), zod ^3.24 (types.ts runtime schemas), tw-animate-css (index.css import), @types/node. Versions mirror the root harness.
2. EXTRA FILE COPIES: hooks/use-mobile.ts + hooks/use-toast.ts and lib/reprobridge/types.ts (imported by ui/ and views respectively).
3. frontend/src/lib/api-client.ts kept as re-export; real logic in lib/reprobridge/client/api-client.ts (spec allowed either).
4. index.html includes Google Fonts link + fallback stacks to replicate next/font variables (--font-inter/--font-geist-mono) that globals.css references; if Forge CSP blocks fonts, system fallbacks render.
5. Theme bootstrap inline script in index.html (pre-paint `.dark` application) to replicate next-themes' blocking script.
6. No-route fallback: unmatched method+path throws ApiError("VALIDATION") with clear message (spec map is exhaustive; needed defensive behavior).

## HANDOFF for Task 5 (backend resolver) — IMPORTANT
- views/kit-detail.tsx (line 433, reachable button) calls `POST /api/kits/{kitId}/handoff`, which is NOT in the 3-a ROUTE_MAP. Client currently throws a clear VALIDATION ApiError for it. If the Forge resolver exposes a `kits.handoff` route (preview harness had it), add `{ pattern: "/kits/{kitId}/handoff", method: "POST", route: "kits.handoff" }` to ROUTE_MAP in frontend/src/lib/reprobridge/client/api-client.ts — a one-line, view-untouched fix. Otherwise Task 5 should wire "submit" as the handoff in that flow.
- Resolver payload contract received per invoke: `{ params, query, body }` — params from {curly} segments, query decoded strings (empty omitted), body = json or undefined. Response MUST be `{ ok, data }` / `{ ok, error:{code,message,details?} }`.
- `/audit` routeKey receives query params `page`, `pageSize`, `action`.
