# ChangeRipple AI — API Contracts

All frontend↔backend calls use Forge Custom UI `invoke()` from @forge/bridge. Contracts below are the implementation spec; Phase 1 resolvers are current, Phase 2+ are planned and must be implemented exactly as specified here. Where Forge behavior is version-sensitive, validate with forge lint + current docs in the relevant phase.

## 1. Response Envelope

Every resolver returns one of:

```ts
type Ok<T>  = { ok: true;  data: T };
type Err    = { ok: false; code: ErrorCode; message: string; details?: unknown };
```

| ErrorCode | Meaning |
| --- | --- |
| VALIDATION_ERROR | Zod parse failed; `details` carries field paths |
| NOT_FOUND | Referenced entity does not exist in this installation |
| PERMISSION_DENIED | Invoking user failed the server-side authorization re-check |
| CONFLICT | Illegal state transition (e.g. approving a non-PROPOSED recommendation) |
| STORAGE_ERROR | Storage adapter read/write failure |
| UPSTREAM_ERROR | Jira/Confluence API failure or unreachable |
| INTERNAL | Unexpected failure; message is safe and generic |

## 2. Phase 1 Resolvers (current)

### 2.1 `invoke('health')`

- Input: `{}` (no payload).
- Output `data`:

```ts
{ status: 'ok'; appVersion: string; seedVersion: string | null; timestamp: string }
```

- Behavior: never mutates; `seedVersion` is null before first seed. Errors map to INTERNAL/STORAGE_ERROR with safe messages.

### 2.2 `invoke('getDashboardMetrics')`

- Input: `{}`.
- Output `data` (computed by the pure core from stored records only; zeros are real zeros):

```ts
{
  totalChanges: number;
  byStatus: { DRAFT: number; IN_REVIEW: number; ANALYZED: number; APPROVED: number; CLOSED: number };
  byDataSource: { USER: number; SYNTHETIC_SEED: number };
  completeRuns: number;
  failedRuns: number;
  highRiskRuns: number;          // riskLevel === 'HIGH' among COMPLETE runs
  pendingRecommendations: number; // status === 'PROPOSED'
  approvedRecommendations: number;
  rejectedRecommendations: number;
  auditEventCount: number;
  lastActivityAt: string | null;  // max updatedAt across changes; null if empty store
}
```

### 2.3 `invoke('getChanges', { status? })`

- Input zod:

```ts
z.object({ status: z.enum(['DRAFT','IN_REVIEW','ANALYZED','APPROVED','CLOSED']).optional() })
```

- Output `data`: `{ changes: ChangeRecord[] }` sorted by updatedAt desc. Empty store returns `{ changes: [] }` — an honest empty list, not an error.

## 3. Planned Resolvers (Phase 2+)

### 3.1 `createChange` (Phase 2)

- Input zod:

```ts
z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().max(2000).optional(),
  supplierName: z.string().trim().min(1).max(120),
  componentId: z.string().trim().min(1).max(80),
  category: z.enum(['SPECIFICATION','MATERIAL','PROCESS','COMPLIANCE']),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})
```

- Output `data`: `{ change: ChangeRecord }` with status DRAFT, dataSource USER.
- Side effects: AuditEvent(CHANGE_CREATED). Permission re-check before write.

### 3.2 `uploadDocumentVersion` (Phase 3)

- Input zod:

```ts
z.object({
  changeId: z.string().min(1),
  version: z.string().trim().min(1).max(40),
  fileName: z.string().trim().min(1).max(200),
  extractedText: z.string().min(1).max(200_000), // backend re-validates size/cap + sanity
})
```

- Preconditions enforced server-side: change exists; client already validated PDF type/MIME and ≤10 MB before extraction; backend re-checks payload bounds and text sanity (non-empty, control-character ratio, suspected-scanned warning appended to warnings).
- Output `data`: `{ documentVersion: DocumentVersion }`.
- Side effects: AuditEvent(DOCUMENT_VERSION_ADDED). The raw file is never transmitted or stored.

### 3.3 `compareVersions` (Phase 3)

- Input zod: `z.object({ changeId: z.string().min(1), previousId: z.string().min(1), currentId: z.string().min(1) })`.
- Output `data`: pure-core diff result — `{ fields: Array<{ field: string; previous: string; current: string; changed: boolean }>; textDiff: Array<{ kind: 'added'|'removed'|'same'; text: string }> }`.
- Errors: NOT_FOUND for missing versions.

### 3.4 `searchJira` / `searchConfluence` (Phase 4)

- Input zod (shared shape):

```ts
z.object({
  changeId: z.string().min(1),
  terms: z.array(z.string().trim().min(1)).min(1).max(20),
  limit: z.number().int().min(1).max(50).default(20),
})
```

- Output `data` (both): `{ results: Array<{ sourceId: string; sourceTitle: string; excerpt: string; matchedTerms: string[] }>; totalAvailable: number | null }`.
- Behavior: server-side authorized Forge API calls; results are normalized into EvidenceReference candidates by the service; empty results return `{ results: [], totalAvailable: 0 }` and the UI shows the honest empty state. Exact API invocation semantics (context, pagination) to be validated against current Atlassian docs in Phase 4.

### 3.5 `runImpactAnalysis` (Phases 5–6)

- Input zod: `z.object({ changeId: z.string().min(1) })`.
- Output `data`:

```ts
{ analysisRun: AnalysisRun; nodes: ImpactNode[]; edges: ImpactEdge[]; evidence: EvidenceReference[];
  recommendations: ActionRecommendation[]; warnings: string[] }
```

- Behavior: executes the 12-step pipeline; persists AnalysisRun + graph + evidence + AuditEvent(ANALYSIS_COMPLETED, RECOMMENDATION_CREATED). Partial failures land in `warnings`; items without evidence carry no fabricated data.

### 3.6 `getImpactReport` (Phase 6)

- Input zod: `z.object({ changeId: z.string().min(1), analysisId: z.string().min(1).optional() })` (latest run when omitted).
- Output `data`: `{ analysisRun, nodes, edges, evidence, recommendations, scoreFactors: Array<{ factor: string; weight: number; contribution: number }>, configuration: object, missingEvidence: string[] }`.
- The report always includes `scoreFactors` and `configuration` (transparency requirement) and states that the score is a prioritization heuristic, not a validated failure probability.

### 3.7 `approveRecommendation` (Phase 7)

- Input zod: `z.object({ recommendationId: z.string().min(1) })`.
- Precondition (service-enforced): recommendation status must be PROPOSED; otherwise CONFLICT (duplicate/second-approval prevention).
- Behavior: permission re-check → create Jira issue (write scope; validate exact scope with forge lint + current docs) → set status APPROVED then CREATED with jiraIssueKey → AuditEvent(TASK_APPROVED + task-created).
- Output `data`: `{ recommendation: ActionRecommendation }` (includes jiraIssueKey).

### 3.8 `rejectRecommendation` (Phase 7)

- Input zod: `z.object({ recommendationId: z.string().min(1) })`.
- Behavior: status PROPOSED → REJECTED; AuditEvent recorded; no product writes.
- Output `data`: `{ recommendation: ActionRecommendation }`.

## 4. Internal Service Contracts

Services live behind the same signatures for both Forge resolvers and rovo/MCP callers.

```ts
DashboardService.getDashboardMetrics(storage: StorageAdapter): Promise<DashboardMetrics>
ChangeService.createChange(storage, input, actor): Promise<ChangeRecord>
DocumentService.uploadDocumentVersion(storage, input, actor): Promise<DocumentVersion>
DocumentService.compareVersions(storage, changeId, previousId, currentId): Promise<VersionDiff>
RetrievalService.searchJira(config, terms, limit): Promise<SearchResults>      // Phase 4
RetrievalService.searchConfluence(config, terms, limit): Promise<SearchResults> // Phase 4
ImpactEngine.run(change, documents, retrieval, weights): Promise<ImpactResult>  // steps 1–11
RiskScorer.score(factors, weights): { riskLevel, factors, confidence }          // pure, transparent
ApprovalService.approve(storage, recommendationId, actor): Promise<ActionRecommendation>
ApprovalService.reject(storage, recommendationId, actor): Promise<ActionRecommendation>
AuditService.append(storage, event: AuditEventInput): Promise<AuditEvent>
```

Rules: services parse inputs with core zod schemas, perform permission re-checks for mutations, and never let the raw upstream exceptions escape (they map to UPSTREAM_ERROR with safe messages).

## 5. MCP Tool Specs (Phase 9, rovo:mcp)

The server exposes exactly five tools. Manifest syntax must be validated with forge lint + current docs in Phase 9. All outputs reuse the resolver contract shapes.

| Tool | Input (zod) | Output | Notes |
| --- | --- | --- | --- |
| `get-change` | `{ changeId: string }` | `{ change: ChangeRecord, latestRun: AnalysisRun \| null }` | Read-only |
| `find-related-work` | `{ changeId: string, limit?: number }` | `{ nodes: ImpactNode[], edges: ImpactEdge[] }` | Read-only; empty graph returned honestly |
| `get-impact-report` | `{ changeId: string, analysisId?: string }` | same as `getImpactReport` | Read-only; includes scoreFactors + configuration |
| `get-evidence` | `{ changeId: string, evidenceId?: string }` | `{ evidence: EvidenceReference[] }` | Read-only; filtered to one item when evidenceId given |
| `create-review-task` | `{ changeId: string, recommendationId?: string, title: string, description: string, owner: string }` | `{ recommendation: ActionRecommendation }` with status PROPOSED | WRITE — requires explicit human approval in the Action Center; records an AuditEvent; never writes to Jira directly |

`create-review-task` is the only write tool. It creates or updates a PROPOSED recommendation and routes through the approval gate (F6); the MCP caller cannot bypass it. The four read tools are read-only and installation-scoped.

## 6. Conventions

1. IDs are opaque strings; clients must not parse them for meaning.
2. Timestamps are ISO 8601 strings in UTC.
3. Arrays are never null — empty results are empty arrays.
4. Every mutation is idempotent-unfriendly by design: repeat approvals produce CONFLICT, not duplicate writes.
5. Error `message` strings are safe for display; `details` carries only field paths or non-sensitive context.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
