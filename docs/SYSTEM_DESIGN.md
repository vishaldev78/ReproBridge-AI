# ChangeRipple AI — System Design

## 1. Component / Module Diagram

```
                        ┌──────────────────────────────────────────────────────────┐
                        │                    ATASSIAN FORGE APP                    │
                        │                                                          │
  ┌──────────────┐      │  ┌────────────────────────────┐      ┌───────────────┐  │
  │ Atlassian    │      │  │   Forge Custom UI (iframe) │      │ Forge backend │  │
  │ product UI   │◄─────┼──┤   React 18 + TS + Tailwind │invoke│  @forge/      │  │
  │ jira:globalP │      │  │   Command Center views     ├──────┤  resolver fns │  │
  └──────────────┘      │  └────────────────────────────┘      └──────┬────────┘  │
                        │                                             │           │
                        │                                             ▼           │
                        │                                   ┌───────────────────┐ │
                        │                                   │  Service layer    │ │
                        │                                   │  (zod + authz     │ │
                        │                                   │  re-checks)       │ │
                        │                                   └────┬─────────┬────┘ │
                        │                                        │         │      │
                        │                    ┌───────────────────┘         └────┐ │
                        │                    ▼                                  ▼ │
                        │          ┌──────────────────┐        ┌──────────────────┐│
                        │          │ StorageAdapter   │        │ Product API      ││
                        │          │ (interface)      │        │ clients (Ph 4+)  ││
                        │          └───────┬──────────┘        │ Jira / Confluence││
                        │                  │                   └──────────────────┘│
                        │                  ▼                                       │
                        │          ┌──────────────────┐                            │
                        │          │ Forge KVS cr:*   │ Phase 2+: Custom Entity    │
                        │          │ (installation-   │ Store (after validation)   │
                        │          │  scoped)         │                            │
                        │          └──────────────────┘                            │
                        └──────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────────────┐
  │ SHARED PURE DOMAIN CORE — changeripple-ai/src/core (TypeScript, no I/O)      │
  │ entities+zod · dashboard metrics · diff · graph builder · risk scorer · seed │
  │        consumed by BOTH Forge services AND the Next.js harness below         │
  └──────────────┬───────────────────────────────────────────────┬───────────────┘
                 │                                               │
  ┌──────────────▼───────────────────────────────┐  ┌────────────▼───────────────┐
  │ LOCAL PREVIEW HARNESS (this sandbox)         │  │ Rovo layer (Ph 8–9)        │
  │ Next.js 16 + Prisma/SQLite + Bun             │  │ rovo:agent (read-only      │
  │ same Command Center UI · synthetic seed      │  │  answers from records)     │
  │ clearly labeled SYNTHETIC_SEED               │  │ rovo:action (zod inputs)   │
  │ DEV/PREVIEW ONLY — deliverable is Forge app  │  │ rovo:mcp (exactly 5 tools) │
  └──────────────────────────────────────────────┘  └────────────────────────────┘
```

## 2. Data Flow per Phase

| Phase | Flow |
| --- | --- |
| 1 | Custom UI loads → `invoke('health')` → resolver returns app status → `invoke('getDashboardMetrics')` → service loads stored records via StorageAdapter → pure dashboard math → metrics rendered. `invoke('getChanges',{status?})` feeds the Changes list. |
| 2 | New Change form → `createChange` → zod parse → permission re-check → core creates ChangeRecord (dataSource USER) → StorageAdapter persists → AuditEvent(CHANGE_CREATED) → list refreshes. |
| 3 | New Change: upload → browser PDF.js extracts text → `uploadDocumentVersion` sends text+metadata → backend validates (size caps, sanity) → DocumentVersion stored (raw file never stored) → `compareVersions` diffs prev vs current in pure core → diff result rendered. |
| 4 | Integrations view enables Jira/Confluence (IntegrationConfig) → server-side authorized searches via `searchJira` / `searchConfluence` → results normalized into EvidenceReference records. |
| 5 | `runImpactAnalysis` → core pipeline steps 1–8 (fields → diff → identifiers → Jira/Confluence queries → normalize → graph build CONFIRMED/POSSIBLE) → ImpactNode/ImpactEdge persisted. |
| 6 | Pipeline steps 9–11 → transparent priority score (configurable weights) → evidence-backed report → AnalysisRun (status, riskLevel, confidence, warnings) + evidence + AuditEvent(ANALYSIS_COMPLETED) persisted → `getImpactReport` renders. |
| 7 | Action Center → `approveRecommendation` → re-validate + re-check permission → guard against duplicates → create Jira issue (write scope) → record jiraIssueKey → AuditEvent(TASK_APPROVED / task created). `rejectRecommendation` records rejection. |
| 8 | Rovo agent + rovo:action modules call the same services with zod-validated inputs; agent answers cite stored records only; never auto-approves. |
| 9 | rovo:mcp server exposes exactly 5 tools (get-change, find-related-work, get-impact-report, get-evidence, create-review-task); create-review-task routes through the approval gate and records an AuditEvent. |

## 3. Resolver Contract Summary

Full input zod schemas and output shapes live in API_CONTRACTS.md; this table is the index.

| Resolver | Phase | Purpose | Writes |
| --- | --- | --- | --- |
| `health` | 1 | App status/version/seed marker | No |
| `getDashboardMetrics` | 1 | Command Center metrics from stored data | No |
| `getChanges` | 1 | List changes, optional status filter | No |
| `createChange` | 2 | Create ChangeRecord + audit | Yes |
| `uploadDocumentVersion` | 3 | Store browser-extracted text + metadata | Yes |
| `compareVersions` | 3 | Diff two document versions | No |
| `searchJira` / `searchConfluence` | 4 | Authorized searches → evidence | No |
| `runImpactAnalysis` | 5–6 | Full pipeline, persist graph + report | Yes |
| `getImpactReport` | 6 | Report for a change | No |
| `approveRecommendation` / `rejectRecommendation` | 7 | Approval gate for writes | Yes |

All responses use the envelope `{ ok: true, data }` or `{ ok: false, code, message, details? }`.

## 4. StorageAdapter Interface

The service layer depends only on this interface. Two implementations exist: `KvsStorageAdapter` (Forge, Phase 1) and `PrismaStorageAdapter` (Next.js harness). Phase 2+ Custom Entity Store migration adds a third adapter without touching services or the core.

```ts
interface StorageAdapter {
  loadDashboardData(): Promise<DashboardData>;            // changes, runs, recommendations, audit tail
  listChanges(status?: ChangeStatus): Promise<ChangeRecord[]>;
  getChange(id: string): Promise<ChangeRecord | null>;
  createChange(input: CreateChangeInput): Promise<ChangeRecord>;
  listDocumentVersions(changeId: string): Promise<DocumentVersion[]>;
  addDocumentVersion(input: DocumentVersionInput): Promise<DocumentVersion>;
  listEvidence(changeId: string): Promise<EvidenceReference[]>;
  addEvidenceBatch(items: EvidenceInput[]): Promise<EvidenceReference[]>;
  listImpactNodes(changeId: string): Promise<ImpactNode[]>;
  listImpactEdges(changeId: string): Promise<ImpactEdge[]>;
  saveImpactGraph(nodes: ImpactNode[], edges: ImpactEdge[]): Promise<void>;
  saveAnalysisRun(run: AnalysisRun): Promise<AnalysisRun>;
  listAnalysisRuns(changeId: string): Promise<AnalysisRun[]>;
  listRecommendations(analysisId: string): Promise<ActionRecommendation[]>;
  addRecommendations(items: RecommendationInput[]): Promise<ActionRecommendation[]>;
  updateRecommendationStatus(id: string, patch: RecommendationPatch): Promise<ActionRecommendation>;
  appendAuditEvent(event: AuditEventInput): Promise<AuditEvent>;
  listAuditEvents(changeId?: string, limit?: number): Promise<AuditEvent[]>;
  getIntegrationConfig(product: 'jira' | 'confluence'): Promise<IntegrationConfig | null>;
  upsertIntegrationConfig(config: IntegrationConfig): Promise<IntegrationConfig>;
}
```

Every method validates inputs/outputs with the core zod schemas before returning, so corrupt storage yields a safe `STORAGE_ERROR`, not garbage in the UI.

## 5. Seeding Approach

- The core contains a deterministic synthetic seed generator: fixed input constants, no randomness, stable ids and timestamps — verified by a Vitest determinism test.
- Forge Phase 1: the seed is written to `cr:*` KVS keys on first run; `cr:seedVersion` marks seed identity and generation time. Re-seeding only replaces records where `dataSource = SYNTHETIC_SEED`; user records are never touched.
- Harness: the same generator writes to Prisma/SQLite at dev-seed time.
- All seed records carry `dataSource: SYNTHETIC_SEED` and the UI labels them clearly; user-created records carry `dataSource: USER`.
- The seed exists to make the dashboard demonstrable before Phases 2–3 are built; it is labeled as synthetic everywhere it appears, in the UI and in docs.

## 6. Error Handling Strategy

- **Envelope discipline**: every resolver returns the envelope; the UI renders `data` on success and a safe message on failure. No fake success messages anywhere.
- **Error codes**: `VALIDATION_ERROR`, `NOT_FOUND`, `PERMISSION_DENIED`, `STORAGE_ERROR`, `UPSTREAM_ERROR` (Jira/Confluence failures), `CONFLICT` (e.g. duplicate approval), `INTERNAL`. Defined once in the core and reused by resolvers, rovo:action, and MCP tools.
- **Safe messages**: user-facing messages never include stack traces, storage keys, upstream tokens, or internal identifiers beyond what the user already knows.
- **Partial failure**: an analysis that completes with some degraded steps records what failed in `AnalysisRun.warnings` (JSON array string) and still renders honestly, with missing evidence listed as "impact unknown — no accessible evidence found" where applicable.
- **Untrusted content**: document text and retrieved Confluence/Jira content are data, never instructions; they are stored, quoted as excerpts, and never executed or interpreted as commands.

## 7. Tenant Isolation Design

1. **Platform boundary**: Forge KVS is installation-scoped; separate installations cannot see each other's keys. The app never encodes tenant identity into keys, because the platform already isolates by installation.
2. **No cross-tenant queries**: there is no admin path that reads other installations' data; Phase 2+ Custom Entity Store usage must preserve this property (validate at migration time with forge lint + current docs).
3. **User-level authorization**: every resolver re-checks the invoking user's permissions for the operation server-side; the UI hiding a button is never the security control.
4. **Product API calls run with authorized Forge contexts** and only access data the installing user/org granted (validate exact context semantics against current docs in Phase 4).
5. **Writes are human-gated**: even within a tenant, no write to Jira/Confluence occurs without an explicit approval action recorded in the audit trail.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
