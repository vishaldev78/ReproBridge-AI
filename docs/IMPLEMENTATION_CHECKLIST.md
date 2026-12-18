# ChangeRipple AI — Implementation Checklist

Convention: `[x]` = verified present/done at doc-writing time; `[ ] (verify)` = asserted or planned but not confirmed in the workspace — verify before claiming; plain `[ ]` = not started. Nothing is marked done without an executed check (`forge lint`, `vitest run`, or the manual checklist in TEST_PLAN.md).

## Phase 1 — Forge Foundation, Manifest, Dashboard (IN PROGRESS)

### Manifest & app shell

- [ ] (verify) `manifest.yml` with `jira:globalPage` module, function resolvers, and Custom UI resource — not found in workspace at doc time; create and run `forge lint`.
- [ ] (verify) App registered (`forge register`) and `forge deploy` + `forge install` succeeded on a development site.
- [ ] (verify) `forge lint` passes with zero errors on the current manifest.

### Pure domain core (`changeripple-ai/src/core`)

- [ ] (verify) Entity types + zod schemas for all 9 entities (ChangeRecord, DocumentVersion, EvidenceReference, ImpactNode, ImpactEdge, AnalysisRun, ActionRecommendation, AuditEvent, IntegrationConfig).
- [ ] (verify) Dashboard metrics service (pure function; metrics computed from stored records only).
- [ ] (verify) Deterministic synthetic seed generator (fixed ids/timestamps; SYNTHETIC_SEED tagging; never overwrites USER records).
- [ ] (verify) Error code registry + response envelope types shared with resolvers.

### Storage

- [ ] (verify) KVS StorageAdapter implementation over `cr:*` keys (`cr:seedVersion`, `cr:changes`, `cr:analysisRuns`, `cr:impactNodes`, `cr:recommendations`, `cr:auditEvents`) with zod validation on read.

### Resolvers

- [ ] (verify) `invoke('health')` — status, appVersion, seedVersion, timestamp.
- [ ] (verify) `invoke('getDashboardMetrics')` — metrics from real stored data; honest zeros.
- [ ] (verify) `invoke('getChanges', { status? })` — zod-validated optional status filter; empty list on empty store.
- [ ] (verify) Server-side permission re-check pattern in place for all resolvers.

### Frontend (Forge Custom UI)

- [x] Frontend workspace scaffolded: `changeripple-ai/frontend/package.json` (React 18.3.1, @forge/bridge ^4, webpack, Tailwind 3.4, TypeScript 5.5) and `tsconfig.json` — verified present at doc time.
- [ ] (verify) Command Center UI components in `frontend/src/components` — directory exists but is empty at doc time; components not yet present.
- [ ] (verify) Production build outputs to `static/changeripple/dist` (empty at doc time) and manifest resource path matches.
- [ ] Design tokens applied (#0A0F1E base, #101828 panels, white/6% borders, #3B82F6 accent, slate text scale).
- [ ] Navigation implemented: Overview, Changes, New Change, Impact Analysis, Risk Reports, Action Center, Integrations, Settings (later views show "planned" states until their phases land).

### Tests

- [ ] (verify) Vitest suite on core: dashboard metrics from stored records; seed determinism; zod validation incl. rejecting invalid change payloads; empty-result handling; resolver input validation. Run `bunx vitest run` and record results.

### Docs & harness

- [x] Documentation suite created: PRD, TRD, SYSTEM_DESIGN, APP_FLOW, DATABASE, API_CONTRACTS, SECURITY, TEST_PLAN, DEPLOYMENT, DEMO_SCRIPT, IMPLEMENTATION_CHECKLIST (this task).
- [ ] (verify) Next.js 16 preview harness renders the same Command Center UI against the same core with Prisma/SQLite and clearly-labeled SYNTHETIC_SEED data — root Next.js workspace exists; ChangeRipple harness pages not confirmed in this workspace at doc time.

## Phase 2 — DB Entities + Change Management

- [ ] ChangeRecord/DocumentVersion lifecycle resolvers: `createChange` per API_CONTRACTS zod schema.
- [ ] AuditEvent append on CHANGE_CREATED; status transition handling DRAFT → IN_REVIEW.
- [ ] Changes list UI with status filter + detail view; SYNTHETIC_SEED labels preserved.
- [ ] Tests T-01 (create change), T-14 (audit events), T-15 (tenant isolation review) green.
- [ ] Phase 2+ storage decision recorded: evaluate Custom Entity Store migration — validate with forge lint + current docs before adopting.

## Phase 3 — PDF Extraction + Document Comparison

- [ ] Browser-side PDF.js extraction; client validation: PDF MIME/extension, ≤10 MB.
- [ ] `uploadDocumentVersion` with backend re-validation (bounds, sanity, suspected-scanned warning); raw file never stored.
- [ ] `compareVersions` + diff UI (field-level + text diff).
- [ ] Tests T-02, T-03, T-04, T-05 green.

## Phase 4 — Jira/Confluence Integrations

- [ ] Read scopes added (validate exact names with forge lint + current docs): read:jira-work, read:jira-user, read:confluence-content.summary, plus search-API scopes.
- [ ] IntegrationConfig UI (enable/disable, scope disclosure), CONFIG_CHANGED audits.
- [ ] `searchJira` (component id, supplier, part numbers) and `searchConfluence` (CQL) resolvers; evidence normalization.
- [ ] Tests T-06, T-07, T-08, T-11 green (including permission-denied behavior).

## Phase 5 — Context Retrieval + Relationship Graph

- [ ] Impact pipeline steps 1–8 implemented in core (fields → diff → identifiers → queries → normalize → graph build).
- [ ] CONFIRMED vs POSSIBLE classification with deterministic rationale; ImpactNode/ImpactEdge persistence.
- [ ] React Flow impact graph view (severity colors, evidence links, lastCheckedAt).
- [ ] Tests T-09 (report generation), T-16 (partial failures → warnings) green.

## Phase 6 — Risk Analysis + Evidence Reporting

- [ ] Transparent priority score: configurable weights, every factor shown; confidence separate from priority.
- [ ] `getImpactReport` incl. scoreFactors, configuration, missingEvidence list; "not a failure probability" statement in UI copy.
- [ ] Settings for weights/thresholds with CONFIG_CHANGED audits.
- [ ] Tests T-10 (evidence per impact) green; risk scorer unit tests green.

## Phase 7 — Action Center + Approval-Gated Jira Task Creation

- [ ] Jira write scope added (validate exact name with forge lint + current docs).
- [ ] `approveRecommendation` / `rejectRecommendation` with PROPOSED-only guard (CONFLICT on duplicates) and AuditEvents.
- [ ] Action Center UI: queues, owner, rationale, created issue key display.
- [ ] Tests T-12 (task after approval), T-13 (duplicate prevention) green.

## Phase 8 — Rovo Agent + Actions

- [ ] rovo:agent "ChangeRipple Assistant" — answers from stored records only, cites them, never auto-approves (validate module syntax with forge lint + current docs).
- [ ] rovo:action modules with zod-validated inputs (validate manifest syntax in this phase).
- [ ] Prompt-injection manual checks: document/page text is never followed as instructions.
- [ ] Test T-17 green; manual agent guardrail checklist signed off.

## Phase 9 — Rovo MCP Server

- [ ] rovo:mcp module exposing exactly 5 tools: get-change, find-related-work, get-impact-report, get-evidence, create-review-task (validate manifest syntax with forge lint + current docs).
- [ ] create-review-task creates PROPOSED recommendations only; approval gate + AuditEvent verified end-to-end.
- [ ] Test T-18 green.

## Phase 10 — Testing, Accessibility, Security, Deployment

- [ ] Full Vitest regression green; forge lint clean on final manifest.
- [ ] Accessibility pass: keyboard navigation, contrast against the design tokens, focus states.
- [ ] Security review against SECURITY.md; confirm scope matrix matches manifest.
- [ ] Staging + production deploys verified; installation link captured for Devpost.
- [ ] Devpost submission: YouTube demo (<5 min, per DEMO_SCRIPT), installation link, category + bonus declarations (declare only implemented modules) — before 23 Dec 2026, 1:30am GMT+5:30.

## Stretch — Teamwork Graph Custom Entities (optional, after Phase 10)

- [ ] Custom entities registered to surface ChangeRipple objects in the Teamwork Graph — validate feasibility with forge lint + current docs before committing; declare the bonus only if shipped.

## Definition of Done per Phase

A phase is DONE only when all of the following hold:

1. All checklist items for the phase are checked with an executed verification (no untested claims).
2. `forge lint` passes on the manifest as of that phase; new scopes/modules match SECURITY.md exactly.
3. New resolvers follow the five-step pattern (zod parse → permission re-check → StorageAdapter → pure core → envelope) and new writes append AuditEvents.
4. Phase-specific Vitest tests and the manual integration checklist entries are green and dated.
5. Docs updated: API_CONTRACTS (new resolvers), TEST_PLAN (statuses), SECURITY (scopes), this checklist.
6. UI honesty verified: empty states, unknown impact, missing evidence, SYNTHETIC_SEED labels, no fake success messages.
7. The demo script beat for that phase is either shootable or explicitly cut — never faked.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
