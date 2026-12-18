# ChangeRipple AI — Technical Requirements Document

## 1. Technology Stack

| Layer | Technology | Role |
| --- | --- | --- |
| Delivery platform | Atlassian Forge | App hosting, OAuth scope management, installation-scoped storage, Jira/Confluence integration surface |
| Frontend (deliverable) | Forge Custom UI — React 18 + TypeScript + Tailwind CSS | Command Center UI rendered in an iframe inside Atlassian |
| Frontend↔backend bridge | @forge/bridge `invoke()` | Typed calls from Custom UI to Forge resolver functions |
| Backend | Forge hosted resolver functions (@forge/resolver) | All business logic, storage access, and product API calls; nothing trusted from the client |
| Storage (Phase 1) | Forge app-level KVS via `storage` API from @forge/api | Keys prefixed `cr:*`; installation-scoped |
| Storage (Phase 2+) | Forge Custom Entity Store | Structured data migration, only after validation ("validate with forge lint + current docs in the relevant phase") |
| Integrations (Phase 4) | Authorized Forge Jira + Confluence APIs | Issue search, CQL page search, later task creation (approval-gated) |
| PDF extraction (Phase 3) | PDF.js, browser-side | Extracts text from uploaded PDF; backend validates extracted text; raw file never stored |
| Domain core | Pure TypeScript package at `changeripple-ai/src/core` | Entities, zod schemas, dashboard metrics math, diff logic, graph builder, risk scorer, seed generator |
| Validation | zod | Every resolver input, every stored-record read, every rovo:action input |
| Analytics visuals | Recharts | Command Center and risk report charts |
| Impact graph visuals | React Flow (planned, Phase 5) | Impact graph rendering |
| Design system | Tailwind + lightweight local primitives in Forge; shadcn/ui in the harness | See Section 8 (iframe/Radix rationale) |
| Local preview harness | Next.js 16 app + Prisma/SQLite + Bun | Renders the same Command Center UI against the same core with clearly-labeled synthetic seed data; development/preview only |
| Testing | Vitest + forge lint + manual checklists | Unit tests on the pure core; manifest validation; per-phase manual integration checks |

## 2. Forge App Structure and Manifest Modules per Phase

```
changeripple-ai/
├── manifest.yml                  # Forge manifest (Phase 1: jira:globalPage + function resolvers)
├── src/                          # Forge backend (resolver functions)
│   ├── resolvers/                # health, getDashboardMetrics, getChanges, ...
│   ├── services/                 # domain orchestration, uses core + StorageAdapter
│   └── storage/kvs.ts            # KVS StorageAdapter implementation (cr:* keys)
├── src/core/                     # PURE domain core (no Forge imports) — reused by harness
│   ├── entities/                 # types + zod schemas for the 9 entities
│   ├── services/dashboard.ts     # dashboard metrics math
│   ├── engine/impact.ts          # 12-step impact pipeline (Phase 5/6)
│   ├── engine/risk.ts            # transparent risk scoring (Phase 6)
│   └── seed/synthetic.ts         # deterministic synthetic seed generator
├── frontend/                     # Forge Custom UI (React 18 + TS + Tailwind, webpack build)
│   ├── package.json              # present at doc time (react 18.3.1, @forge/bridge ^4, tailwind 3.4)
│   ├── tsconfig.json             # present at doc time
│   └── src/components/           # Command Center UI components
└── static/changeripple/dist/     # built Custom UI bundle output
```

| Phase | Manifest modules / permissions |
| --- | --- |
| 1 | `jira:globalPage` (Command Center), `function` modules for resolvers, Custom UI resource. No OAuth scopes. |
| 2 | No new modules; entity layer + `cr:*` KVS schema formalized. |
| 3 | No new modules; file handling stays browser-side (PDF.js) with backend validation. |
| 4 | Jira/Confluence read scopes (`read:jira-work`, `read:jira-user`, `read:confluence-content.summary`, etc.) — exact scope names to be validated with forge lint + current docs at implementation time. |
| 5–6 | No new modules; impact engine and risk engine are backend code. |
| 7 | Jira write scope (e.g. `write:jira-work`) — validate exact scope with forge lint + current docs; writes are approval-gated. |
| 8 | `rovo:agent` and `rovo:action` modules — validate manifest syntax with forge lint + current docs in this phase. |
| 9 | `rovo:mcp` server module exposing exactly 5 tools — validate manifest syntax with forge lint + current docs in this phase. |
| 10 | Deployment hardening, accessibility pass; optional Teamwork Graph custom entities (stretch). |

## 3. Resolver Pattern

Every resolver follows the same five-step pattern:

1. **Parse input** with a zod schema; reject with `VALIDATION_ERROR` on failure.
2. **Re-check permissions** of the invoking user against the operation (server-side; never trust the client).
3. **Load/persist via the StorageAdapter** — never read/write KVS keys directly from resolver code.
4. **Execute pure core logic** (metrics, diff, graph, scoring) — deterministic and unit-testable.
5. **Return the envelope**: `{ ok: true, data }` or `{ ok: false, code, message, details? }`; append an AuditEvent for every write; on error return safe messages only (no internal details).

Phase 1 resolver surface: `invoke('health')`, `invoke('getDashboardMetrics')`, `invoke('getChanges', { status? })`. More resolvers are added per phase (see API_CONTRACTS.md).

## 4. Storage Strategy

Phase 1 uses app-level KVS (installation-scoped) via the Forge `storage` API from @forge/api. All keys are prefixed `cr:*`. Arrays and nested objects are stored as JSON-encoded strings and validated with zod on every read.

| Key | Content |
| --- | --- |
| `cr:seedVersion` | Seed marker + version + generation timestamp |
| `cr:changes` | JSON array of ChangeRecord |
| `cr:analysisRuns` | JSON array of AnalysisRun |
| `cr:impactNodes` | JSON array of ImpactNode |
| `cr:recommendations` | JSON array of ActionRecommendation |
| `cr:auditEvents` | JSON array of AuditEvent |

Phase 2+ migrates structured data per Atlassian's Forge Custom Entity Store **once validated** ("validate with forge lint + current docs in the relevant phase"). Teamwork Graph custom entities are an optional stretch (Phase 10+). The StorageAdapter interface (SYSTEM_DESIGN.md) isolates all storage code so the migration changes adapters, not services.

Tenant isolation: Forge storage is installation-scoped by the platform; the app never constructs cross-installation queries, and every resolver re-checks the invoking user's permissions before reading or writing.

## 5. Shared Pure Domain Core

`changeripple-ai/src/core` is a pure TypeScript package: no Forge imports, no network, no filesystem. It contains entity types + zod schemas, dashboard metrics math, document diff logic, relationship graph construction, risk scoring, and the deterministic synthetic seed generator.

- The Forge backend imports the same core that the Next.js harness imports. Behavior differences between harness and Forge app can then only come from adapters (storage, retrieval), never from business logic.
- All core functions are pure and synchronous where possible; side effects (storage, product API calls) live behind interfaces injected by callers.
- Vitest unit tests target this core exclusively (metrics math, zod schemas, seed determinism, diff, graph, scoring).

## 6. PDF Extraction Pipeline (Phase 3)

1. User selects a PDF (client-side validation: `.pdf` extension/MIME, ≤10 MB).
2. PDF.js extracts text **in the browser**; the raw file never leaves the browser.
3. The client sends extracted text + metadata (file name, declared version label) to `uploadDocumentVersion`.
4. Backend re-validates: payload size caps, text sanity checks (non-empty, length bounds, control-character ratio), file-type/size rules re-asserted where possible.
5. Only validated extracted text + metadata are stored as a DocumentVersion; the raw file is discarded.
6. Backend treats the extracted text as untrusted data at all times (prompt-injection defense; see SECURITY.md).

## 7. Impact Engine Pipeline (Phase 5/6 — deterministic + testable)

1. Accept validated change.
2. Extract structured fields from document text.
3. Diff previous vs current spec versions.
4. Identify changed component/supplier identifiers.
5. Query authorized Jira (issue search by component id, supplier name, part numbers).
6. Query authorized Confluence (CQL search).
7. Normalize retrieved context.
8. Build relationship graph: CONFIRMED = matched identifiers in extracted doc text or issue/page text; POSSIBLE = partial/keyword matches.
9. Compute transparent priority score (configurable weights; every factor shown).
10. Generate evidence-backed report.
11. Persist AnalysisRun + impact nodes/edges + evidence + AuditEvent.
12. Human reviewer approves recommended actions (explicit approval gate; every write recorded).

Every impact result carries: entityType, externalId, relationshipType, explanation, supporting evidence IDs, confidence, lastCheckedAt. If zero evidence: show "impact unknown — no accessible evidence found"; never fabricate.

## 8. Risk Scoring Design Principles

- **Deterministic**: same inputs + same configuration = same score; no hidden model state.
- **Configurable**: weights and thresholds live in settings, are shown in the UI, and are recorded with each AnalysisRun.
- **Transparent**: every factor and its contribution is displayed; the user can audit the score to its inputs.
- **Separation of concerns**: confidence is computed separately from priority; both are displayed and never merged into one number.
- **Not a failure probability**: the score is a prioritization heuristic. Docs, UI copy, and reports must never describe it as a validated probability of failure.

## 9. Design System and Iframe Rationale

- Palette: dark navy/charcoal background (#0A0F1E base, panels #101828, borders white/6%), subtle blue accent (#3B82F6), slate text scale; professional enterprise SaaS look.
- Recharts for analytics; React Flow planned for impact graphs (Phase 5).
- shadcn/ui is used fully in the Next.js harness. The Forge Custom UI uses Tailwind plus lightweight local primitives instead, because Radix portal behavior inside Forge iframes should be kept minimal — portals/overlays complicate iframe layout, focus, and z-index management. This is a deliberate, documented trade-off, not a capability gap.

Navigation: Overview, Changes, New Change, Impact Analysis, Risk Reports, Action Center, Integrations, Settings.

## 10. Testing Strategy

1. **Vitest unit tests on the pure core**: dashboard metrics math from stored records, zod schema validation (including rejection of invalid change payloads), seed determinism, version diff, graph building, risk scoring.
2. **forge lint** on every manifest change (mandatory for phases 8/9 where module syntax is version-sensitive).
3. **Manual integration checklist per phase**: documented steps to verify against real Jira/Confluence (see TEST_PLAN.md).

## 11. Technical Limitations

1. KVS stores whole-array JSON blobs per key; fine for MVP scale, but a motivation for the Phase 2+ Custom Entity Store migration (to be validated against current Atlassian documentation).
2. Impact discovery quality is bounded by search coverage and PDF text quality; scanned PDFs without a text layer are not supported in the MVP.
3. The risk score is a heuristic prioritization signal, not a validated failure probability.
4. Harness results (Prisma/SQLite, synthetic seed) demonstrate the core, not Forge platform behavior.
5. Rovo manifest details (rovo:agent, rovo:action, rovo:mcp) must be validated with forge lint + current docs in Phases 8–9 before any claim of capability.
6. All Jira/Confluence writes require explicit human approval; there is no auto-remediation path.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
