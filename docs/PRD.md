# ChangeRipple AI — Product Requirements Document

## 1. Product Vision

One change can affect everything. Know the impact before it happens.

ChangeRipple AI is an enterprise Change Impact Intelligence platform for automotive and manufacturing organizations, delivered as an Atlassian Forge app. When a supplier specification or engineering document changes, the work affected by that change is scattered across Jira issues and Confluence pages — and nobody is told. ChangeRipple identifies the change, discovers affected work with evidence, scores risk transparently, and recommends review actions that a human must explicitly approve before anything is written to Jira or Confluence.

## 2. Problem Statement

In automotive and manufacturing programs, a single supplier specification revision (a torque value, a material grade, a tolerance band, a compliance clause) can silently invalidate work captured in dozens of Jira issues and Confluence pages:

- Test plans reference superseded part numbers.
- DFM review pages still describe the old material.
- Procurement issues track the wrong supplier commitment.
- Validation tasks keep running against an obsolete spec revision.

Today this discovery is manual: someone must remember which work might be affected, search Jira and Confluence by hand, and decide severity from memory. Changes are discovered late, after they have already caused rework, missed validation, or compliance exposure. There is no evidence trail explaining why a piece of work was flagged, and there is no auditable approval path from "a spec changed" to "a human reviewed the affected work."

ChangeRipple AI closes this gap inside Atlassian, where the affected work already lives.

## 3. Target Domain

Primary: automotive and manufacturing organizations running engineering and supplier change management in Jira and Confluence. Secondary: any hardware or industrial organization where specification documents drive tracked work.

## 4. Personas

| Persona | Role | Pain | What ChangeRipple gives them |
| --- | --- | --- | --- |
| Priya Sharma — Supplier Quality Engineer | Owns supplier-facing changes at a Tier-1 supplier; must judge whether a spec revision invalidates downstream work | Has to manually hunt for affected issues and pages; no traceable rationale | Evidence-backed impact list per change, with excerpts and relevance reasons; unknown impact shown honestly as unknown |
| Marcus Webb — Design/Release Engineer | Owns components and releases; must know which open issues and documents a change touches | Learns about spec changes from standup conversations, sometimes weeks late | Per-component impact graph (DIRECT vs INDIRECT severity), deterministic and reproducible |
| Elena Cortez — Program Manager | Oversees launch programs; accountable for audit and compliance | No single view of change risk or of who approved what | Command Center metrics, risk reports, and a complete audit trail of every approval and write |

## 5. Modules, User Stories, and Functional Requirements

### Module A — Command Center (Overview)

User stories:

- A1. As a program manager, I open the Command Center and see the number of open changes by status so I can gauge program change load.
- A2. As a program manager, I see how many completed analyses are flagged HIGH risk so I know where to look first.
- A3. As any user, I see pending action recommendations awaiting approval so nothing stalls silently.
- A4. As any user, I see recent audit events so I can verify what the system and my colleagues did.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-A1 | Render metrics computed from real stored data only; never show placeholder success values. |
| FR-A2 | If the store is empty (fresh install), show an explicit empty state with guidance to create the first change. |
| FR-A3 | Metrics must be derivable from the same storage the rest of the app uses (no second source of truth). |

### Module B — Change Management (Changes, New Change)

User stories:

- B1. As a supplier quality engineer, I create a change record with title, description, supplier name, component, category, and effective date.
- B2. As a supplier quality engineer, I attach document versions (PDF) to a change; text is extracted in my browser and only the extracted text and metadata are stored.
- B3. As a design engineer, I view the version history of a change and compare two versions.
- B4. As any user, I filter the change list by status (DRAFT, IN_REVIEW, ANALYZED, APPROVED, CLOSED).

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-B1 | Creating a change requires validated input (zod schema) and writes an AuditEvent (CHANGE_CREATED). |
| FR-B2 | Only PDF files up to 10 MB are accepted; validation includes file type/size checks and backend validation of extracted text. |
| FR-B3 | The raw PDF file is never persisted; only extracted text plus metadata (file name, version, timestamps). |
| FR-B4 | Change status transitions are recorded and visible in the UI. |
| FR-B5 | Seed data, when present, is clearly labeled with dataSource SYNTHETIC_SEED and is visually distinguishable from user data. |

### Module C — Context Intelligence (Integrations, evidence discovery)

User stories:

- C1. As a supplier quality engineer, I connect the app to Jira and Confluence with clearly listed, least-privilege read scopes.
- C2. As the system, for a given change I search authorized Jira issues (by component id, supplier name, part numbers found in the document text).
- C3. As the system, for a given change I search authorized Confluence pages using CQL.
- C4. As any user, I see every retrieved item as evidence with source, title, excerpt, and a stated relevance reason.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-C1 | All Jira/Confluence reads happen server-side via authorized Forge APIs (user context: asDeveloper; validate exact invocation semantics against current docs in Phase 4). |
| FR-C2 | Every evidence item records sourceType (jira.issue, confluence.page, document), sourceId, sourceTitle, excerpt, and relevanceReason. |
| FR-C3 | Empty search results are shown honestly as "no accessible evidence found"; impact without evidence is shown as unknown, never fabricated. |
| FR-C4 | Retrieved content is treated as untrusted data (see Security requirements). |

### Module D — Impact Analysis (Impact Analysis view, graph)

User stories:

- D1. As a design engineer, I run an analysis on a change and see affected Jira issues and Confluence pages as a graph of nodes and relationships.
- D2. As a design engineer, I can tell DIRECT matches (identifiers confirmed in document or issue text) from INDIRECT/partial matches.
- D3. As a design engineer, I can open the supporting evidence for any node.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-D1 | The pipeline is deterministic and re-runnable: the same inputs and configuration produce the same result. |
| FR-D2 | Relationships are CONFIRMED (identifier matched in extracted doc text or issue/page text) or POSSIBLE (partial/keyword match); every node carries severity, confidence in 0..1, explanation, and evidence IDs. |
| FR-D3 | If zero evidence exists for an item, the UI shows "impact unknown — no accessible evidence found". |
| FR-D4 | The impact graph is persisted with the analysis run, not recomputed ad hoc in the UI. |

### Module E — Risk Intelligence (Risk Reports)

User stories:

- E1. As a program manager, I open a risk report and see the risk level (HIGH/MEDIUM/LOW), confidence, and every factor that contributed to the score.
- E2. As a program manager, I can adjust scoring weights in Settings and see the rationale update transparently.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-E1 | The score is a transparent, configurable prioritization signal — not a validated failure probability. The UI and reports must state this. |
| FR-E2 | Confidence is computed separately from priority and both are displayed. |
| FR-E3 | Missing evidence is explicitly listed in the report (what could not be checked and why). |
| FR-E4 | All weights and thresholds are visible in Settings and recorded in the analysis run. |

### Module F — Action Center (approval-gated writes)

User stories:

- F1. As a supplier quality engineer, I see recommended actions (create a Jira review task, update a Confluence page) with owner, rationale, and status.
- F2. As a reviewer, I approve or reject each recommendation explicitly; nothing is written to Jira or Confluence without my confirmation.
- F3. As a reviewer, after approval I see the created Jira issue key recorded on the recommendation.
- F4. As an auditor, every approval, rejection, and write appears in the audit trail.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-F1 | The only path from PROPOSED to CREATED is an explicit human approval action by a permitted user. |
| FR-F2 | Duplicate creation is prevented: a recommendation that is APPROVED or CREATED cannot be approved again; a second approval on the same recommendation is rejected by the service. |
| FR-F3 | Approval and creation each append an AuditEvent (RECOMMENDATION_CREATED, TASK_APPROVED, and task-creation events). |
| FR-F4 | Jira writes use least-privilege write scopes added in Phase 7; the exact scope names must be validated with forge lint and current Atlassian docs at implementation time. |

### Module G — Rovo Assistant (rovo:agent)

User stories:

- G1. As a program manager, I ask the ChangeRipple Assistant "what changed and what does it affect?" and get an answer grounded in stored records only.
- G2. As a reviewer, I can ask the assistant to create a review task; the assistant never completes the write itself — it routes through the approval gate.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-G1 | The agent answers only from stored ChangeRipple records and cites them; it does not browse, guess, or invent. |
| FR-G2 | The agent never auto-approves anything. |
| FR-G3 | rovo:action modules validate all inputs with zod before any service call. |

### Module H — Atlassian MCP (rovo:mcp server)

User stories:

- H1. As an admin or agent operator, I expose exactly five tools: get-change, find-related-work, get-impact-report, get-evidence, create-review-task.
- H2. As an auditor, create-review-task requires explicit human approval and records an AuditEvent.

Functional requirements:

| ID | Requirement |
| --- | --- |
| FR-H1 | The four read tools return the same shapes as the corresponding resolver contracts (single source of truth). |
| FR-H2 | create-review-task is the only write tool and is approval-gated end to end. |

## 6. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| Determinism | Impact and risk logic is a pure, testable core; identical inputs yield identical outputs. |
| Honesty | No fabricated data: empty results, unknown impact, and missing evidence are displayed as such; no fake success messages. |
| Auditability | Every write (create change, add version, run analysis, create/decide recommendation, config change) appends an AuditEvent. |
| Security | Least-privilege scopes added per phase; zod validation on every resolver input; tenant isolation by installation; server-side authorization re-checks. |
| Privacy | Raw PDFs are never stored; only extracted text and metadata. |
| Performance | Dashboard loads from stored data without cross-product calls; analyses are bounded by search result limits (targets to be validated in Phase 5/6). |
| Accessibility | WCAG-aware contrast and keyboard navigation reviewed in Phase 10. |
| Testability | Vitest unit tests on the pure core; forge lint in CI; manual integration checklist per phase. |
| Portability | The domain core runs identically in the Forge app and in the local Next.js preview harness. |

## 7. Out of Scope (MVP)

- PLM/ERP/CAD/ECAD connectors (Teamview, SAP, Siemens, Dassault tools) — the MVP ingests PDF documents and Atlassian context only.
- OCR for scanned PDFs and non-PDF formats.
- Multi-language document understanding beyond the document's own text.
- Automatic approval or automatic writes of any kind.
- Predictive failure modeling; the risk score is not a failure probability.
- Notification channels beyond created Jira tasks (no email/Slack in MVP).
- Mobile-native experience (Forge app renders in Atlassian clients as supported by the platform).
- Teamwork Graph custom entities (stretch, Phase 10+).

## 8. Success Metrics

These are goals to be measured against the working app during the hackathon window; none are claims of current achievement.

| Metric | Definition | Goal |
| --- | --- | --- |
| Time-to-first-impact-view | From creating a change with a document to seeing an evidence-backed impact list | Minutes, fully inside Atlassian |
| Evidence coverage | Share of DIRECT nodes that carry at least one evidence reference | 100% by construction |
| Unknown honesty rate | Analyses with zero evidence display "impact unknown" | 100% by construction |
| Approval traceability | Share of created Jira review tasks traceable to an approved recommendation and AuditEvent | 100% by construction |
| Duplicate-write prevention | Second approvals blocked by the service | 100% by construction |
| Hackathon submission completeness | Demo video (<5 min), installation link, category + bonus declarations on Devpost | Submitted before 23 Dec 2026, 1:30am GMT+5:30 |

## 9. Honest Limitations

1. The risk score is a deterministic, transparent prioritization heuristic. It is not a validated failure probability and must never be presented as one.
2. Impact discovery quality depends on Jira/Confluence search coverage and the text quality of the supplied PDF; poor extraction yields poor (honestly-labeled) results.
3. Confirmed/possible classification is lexical (identifier matching in text), not semantic; it can miss paraphrased references and must be reviewed by humans.
4. Forge platform details that are version-sensitive (Custom Entity Store, rovo:action/rovo:mcp manifest syntax) are marked "to be validated with forge lint + current docs in the relevant phase".
5. The local Next.js harness is a development/preview surface with synthetic seed data; the deliverable is the Forge app, and harness behavior is not evidence of Forge behavior.
6. Phase 1 resolvers (health, getDashboardMetrics, getChanges) are the only contracts currently specified for implementation; everything in Modules C–H is planned, not built.

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
