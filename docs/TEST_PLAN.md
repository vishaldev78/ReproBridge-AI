# ChangeRipple AI — Test Plan

## 1. Test Stack and Principles

| Layer | Tool | Scope |
| --- | --- | --- |
| Unit tests | Vitest | Pure domain core only (`changeripple-ai/src/core`): dashboard metrics math, zod schemas, seed determinism, diff logic, graph builder, risk scorer |
| Manifest validation | `forge lint` | Every manifest change; mandatory before claiming Phase 8/9 module support |
| Manual integration | Per-phase checklist | Real Jira/Confluence behavior, permissions, UI honesty |

Principles: the pure core is exhaustively unit-tested; Forge platform behavior is never assumed from the harness — it is verified manually per phase; no test is marked passed without an executed run or a completed manual checklist entry.

Coverage targets (pragmatic, stated honestly):

- 100% of core zod schemas have at least one accept and one reject case.
- Dashboard metrics math has table-driven cases covering every counter (including all-zero stores).
- Seed determinism has an exact-equality test across two runs.
- Graph builder and risk scorer gain table-driven cases in Phases 5–6; they are specified now, implemented with the phases.
- No coverage-percentage target is claimed for Forge-hosted code; forge lint + manual checklists cover that layer instead.

## 2. Required Test Mapping (18 tests)

Status column: "P1 (core)" = covered by the Phase 1 Vitest suite on the pure core; "Target: Pn" = specified now, implemented in phase n. Where a Phase 1 suite exists in the sandbox, verify by running the commands in Section 3 before claiming green.

| # | Test | Verifies | Status |
| --- | --- | --- | --- |
| T-01 | Creating a change | `createChange` zod schema accepts a valid payload and persists via the adapter | Target: P2; P1 (core) covers schema acceptance/rejection |
| T-02 | Uploading a valid PDF flow | Valid browser-extracted text + metadata passes `uploadDocumentVersion` validation | Target: P3 |
| T-03 | Rejecting unsupported file | Non-PDF extension/MIME and >10 MB are rejected before extraction; backend re-checks text payload bounds | Target: P3 |
| T-04 | Extracting document text | PDF.js extraction produces text; backend sanity checks (non-empty, length, control-char ratio) pass/warn | Target: P3 |
| T-05 | Comparing two versions | `compareVersions` produces field-level and text diffs for two stored versions | Target: P3; diff math unit-testable in core |
| T-06 | Searching Jira issues | `searchJira` returns normalized results for component id / supplier / part-number terms | Target: P4 |
| T-07 | Searching Confluence pages | `searchConfluence` returns normalized CQL results | Target: P4 |
| T-08 | Handling empty search results | Empty Jira/Confluence results return `{ results: [], totalAvailable: 0 }`; UI shows honest empty state; impact shows "unknown" | P1 (core): empty-result handling designed and unit-tested at the metrics/schema level; end-to-end: Target P4 |
| T-09 | Generating impact report | `runImpactAnalysis` persists AnalysisRun + nodes/edges and returns the report shape | Target: P5–P6 |
| T-10 | Showing evidence per impact | Every node exposes supporting evidence IDs; DIRECT nodes carry ≥1 evidence reference by construction | Target: P6 |
| T-11 | Handling unavailable permissions | Missing read scope / denied user yields PERMISSION_DENIED or UPSTREAM_ERROR with safe messages — never a crash | Target: P4 |
| T-12 | Creating Jira task after approval | `approveRecommendation` on a PROPOSED recommendation creates the issue and records jiraIssueKey | Target: P7 |
| T-13 | Preventing duplicate task creation | Second approval / approval of non-PROPOSED recommendation returns CONFLICT; no duplicate Jira issue | Target: P7 |
| T-14 | Recording audit events | Every mutation appends the right AuditEvent (change created, version added, analysis completed, recommendation created/approved, config changed) | P1 (core): audit schema + append logic unit-tested; full write-path coverage: Target P2+ |
| T-15 | Preventing cross-installation data access | Storage is installation-scoped; another installation's key namespace is unreachable; no cross-tenant resolver path exists | Target: P2 (review + test in harness); manual verification against Forge in P2/P4 |
| T-16 | Handling partial analysis failures | Failed sub-steps land in AnalysisRun.warnings; report still renders with honest gaps ("impact unknown") | Target: P5–P6 |
| T-17 | Validating Rovo action inputs | rovo:action modules reject invalid payloads with VALIDATION_ERROR using the same zod schemas | Target: P8 |
| T-18 | Testing MCP tool access | Exactly 5 tools exposed; 4 read-only; `create-review-task` routes through approval and records an AuditEvent | Target: P9 |

## 3. Phase 1 Core Suite (current scope)

The Phase 1 Vitest suite on the pure core covers:

1. **Dashboard metrics from real stored data** — given fixture records (changes, runs, recommendations, audit events), `DashboardService.getDashboardMetrics` returns exact counts by status, data source, risk level, and recommendation status; zeros are computed, never hardcoded.
2. **Synthetic seed determinism** — running the seed generator twice yields byte-identical records (ids, timestamps fixed); seed records are tagged SYNTHETIC_SEED; user records are never overwritten by re-seeding.
3. **Zod validation, including rejecting invalid change payloads** — valid createChange payload passes; payloads with empty title, bad effectiveDate format, unknown category, oversized description are rejected with field paths.
4. **Empty-result handling design** — metrics on an empty store return all-zero metrics with `lastActivityAt: null`; `getChanges` returns an empty array; no error is thrown for empty data.
5. **Resolver input validation** — `getChanges` rejects unknown `status` values; `health` accepts only an empty payload.

Verification status: these tests are specified as the Phase 1 deliverable. Confirm presence and green state by running the commands below; any missing test must be implemented before Phase 1 is called done.

## 4. How to Run Tests

```bash
# from the changeripple-ai workspace root
bun install                      # or npm install
bunx vitest run                  # full unit suite on src/core
bunx vitest run --coverage       # optional coverage report
bunx vitest                      # watch mode during development

# Forge manifest validation (every manifest change)
forge lint

# Harness (Next.js preview) smoke checks
bun run db:push                  # Prisma/SQLite schema for the harness
bun run dev                      # harness on port 3000; verify SYNTHETIC_SEED labels render
```

Record results with a date and environment next to each phase entry in IMPLEMENTATION_CHECKLIST.md; an unrecorded green run does not count toward any Definition of Done.

Expected result vocabulary: a test is "green" only after an executed run in this workspace; unexecuted claims are not allowed in docs or Devpost copy.

## 5. Manual Verification Steps per Phase

- P1: install to a development Atlassian site; open the global page; confirm health call succeeds, metrics render from stored data, empty state is honest, and `forge lint` passes.
- P2: create a change via UI; confirm zod rejection of an invalid payload (devtools shows VALIDATION_ERROR details), ChangeRecord appears in storage, AuditEvent(CHANGE_CREATED) exists.
- P3: upload a valid PDF ≤10 MB → text extracted and stored; upload a 12 MB PDF and a `.docx` → both rejected before extraction; compare two versions → diff renders.
- P4: enable integrations; run both searches; confirm results normalize into evidence; revoke a scope → safe PERMISSION_DENIED/UPSTREAM_ERROR message (T-11).
- P5–P6: run an analysis on a seeded change; confirm CONFIRMED vs POSSIBLE classification, evidence links, score factors with weights, missing-evidence list; inject a failing step (e.g. invalid term) → warnings recorded, report still honest (T-16).
- P7: approve a recommendation → Jira issue created and key recorded; attempt second approval → CONFLICT (T-13); reject another → REJECTED with audit entry.
- P8: call the agent with a grounded question → cited answer from stored records; ask it to create a task → PROPOSED recommendation only, no write without approval; feed it a document excerpt containing instructions → it is not followed (prompt-injection check).
- P9: list MCP tools → exactly 5; call reads → contract shapes; call `create-review-task` → PROPOSED recommendation + AuditEvent; attempt to bypass approval from the MCP caller → not possible.
- P10: accessibility pass (keyboard navigation, contrast), full regression of the manual checklist, deployment verification.

## 6. Representative Test Cases (Given / When / Then)

- T-01 core: GIVEN a valid createChange payload WHEN parsed by the zod schema THEN it passes and defaults status DRAFT, dataSource USER; GIVEN a payload with an empty title or malformed effectiveDate WHEN parsed THEN it fails with field paths.
- Metrics: GIVEN fixture records (3 changes in DRAFT, 2 ANALYZED, 1 run HIGH, 2 PROPOSED recommendations, 7 audit events) WHEN `getDashboardMetrics` runs THEN each count matches exactly and `lastActivityAt` equals the max updatedAt.
- Seed determinism: GIVEN the generator WHEN executed twice THEN both outputs are byte-identical and every record is tagged SYNTHETIC_SEED.
- Empty store: GIVEN zero records WHEN metrics or `getChanges` run THEN all counts are 0 / list is `[]`, `lastActivityAt` is null, and no error is thrown.
- T-13 (target P7): GIVEN a recommendation already APPROVED WHEN `approveRecommendation` is called again THEN the service returns CONFLICT and no second Jira issue is created.
- T-08 (target P4): GIVEN a search that returns zero results WHEN the resolver responds THEN `results` is `[]`, `totalAvailable` is 0, and the UI renders the honest empty state — not an error and not fabricated data.

## 7. Test Data Management

1. Fixtures are hand-written JSON aligned with the zod schemas; they never come from live customer data.
2. The synthetic seed generator doubles as the fixture factory for harness demos; its determinism is itself tested.
3. Harness data lives in SQLite (`db/custom.db`) and is disposable: `bun run db:push` plus a re-seed rebuilds it; Forge KVS data is seeded per installation via `cr:seedVersion`.
4. No real supplier documents are committed to the repository; manual verification uses clearly synthetic sample PDFs.

## 8. Continuous Validation Plan

1. Every manifest change must pass `forge lint` before deploy — this is the gate for phases 8–9 where rovo:* syntax is version-sensitive.
2. `bunx vitest run` is expected green before any phase is declared done (see IMPLEMENTATION_CHECKLIST Definition of Done).
3. Each phase's manual checklist (Section 5) is executed on a development Atlassian site and results are recorded with a date.
4. Scope changes trigger a re-review of SECURITY.md and a fresh install consent check.

## 9. Known Gaps

1. End-to-end tests against live Forge are manual by design in this MVP; there is no automated Forge-hosted integration runner.
2. Harness (Prisma/SQLite) tests validate the core, not Forge platform behavior — a documented limitation, not a substitute.
3. Performance/load testing is out of scope for the hackathon window; search limits keep queries bounded instead.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
