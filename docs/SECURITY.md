# ChangeRipple AI — Security Plan

## 1. OAuth Scope Matrix per Phase

Least privilege: scopes are added only in the phase that first needs them, and each addition is re-validated with forge lint + current Atlassian documentation at implementation time (scope names are version-sensitive).

| Phase | Scopes added | Purpose |
| --- | --- | --- |
| 1 | None | Dashboard reads from app storage only |
| 2 | None (app storage is granted by the Forge platform; verify current policy at implementation) | Entity layer over KVS `cr:*` |
| 3 | None | PDF text extraction is browser-side; backend validates text payloads |
| 4 | `read:jira-work`, `read:jira-user`, `read:confluence-content.summary`, plus any scope required by the search APIs (exact names to be validated) | Issue search, CQL page search |
| 5–6 | No new scopes | Retrieval + analysis reuse Phase 4 reads |
| 7 | Jira write scope (e.g. `write:jira-work` — validate exact name) | Approval-gated review task creation |
| 8 | Rovo module permissions per current manifest docs (validate) | rovo:agent + rovo:action |
| 9 | rovo:mcp permissions per current manifest docs (validate) | 5-tool MCP server |
| 10 | No new scopes | Hardening, a11y, deployment |

Rules: no scope is requested "just in case"; the Integrations view lists every granted scope and what it allows; scope changes are recorded via AuditEvent(CONFIG_CHANGED) where they alter configuration.

## 2. Input Validation Policy

1. Every resolver input is parsed with a zod schema before any logic runs (see API_CONTRACTS.md for schemas).
2. Every stored record is re-validated with the same core schemas on read; corrupt records yield STORAGE_ERROR, not silent garbage.
3. String bounds are enforced everywhere (titles 3–200, extracted text ≤200,000 chars, term lists ≤20 items, search limits ≤50).
4. rovo:action modules use the same zod schemas as resolvers — one source of truth.
5. Rejection messages are safe: field paths only, never raw payloads echoed back.
6. Validation is centralized in the core: resolvers, rovo:action modules, MCP tools, and storage reads all use the same schemas, so a rule change lands once and applies everywhere.

## 3. Tenant Isolation

- Forge KVS is installation-scoped by the platform; the app never encodes tenant identity into keys and never attempts cross-installation reads.
- Every mutating resolver re-checks the invoking user's permissions server-side before writing; hiding UI elements is never the security control.
- Phase 2+ Custom Entity Store adoption must preserve installation scoping — validate with forge lint + current docs at migration time.
- Product API calls (Phase 4+) run in the authorized Forge context so access is bounded by what the installing organization granted (validate context semantics in Phase 4).

## 4. File Upload Validation (PDF only, ≤10 MB)

Layer 1 — browser (before extraction): accept only `.pdf` extension and PDF MIME type; enforce ≤10 MB; reject anything else with an explicit message.
Layer 2 — extraction: PDF.js runs in the browser; the raw file never leaves the browser.
Layer 3 — backend re-validation of the text payload: declared bounds (≤200,000 chars), non-empty content, control-character ratio check, suspected-scanned/very-short-text warning surfaced to the user.
Layer 4 — storage: only extracted text + metadata (file name, version label, timestamps) are stored as DocumentVersion. The raw PDF is never persisted, never logged, never cached server-side.

## 5. Threats and Mitigations

| Threat | Mitigation |
| --- | --- |
| Malicious PDF text crafted to manipulate the analysis or the agent | Document text is data, never instructions; stored as quoted excerpts; agent answers only from stored records |
| Injected instructions inside Confluence/Jira page content | Same treatment as document text; retrieval excerpts are length-capped and quoted |
| Prompt-injection via uploaded document into rovo:action | Actions validate inputs with zod; the only write path is the human approval gate |
| Unauthorized cross-installation read | Installation-scoped KVS; no tenant identifiers in keys; no admin cross-tenant path |
| Privileged user forcing a write without review | No code path exists; the approval gate is enforced server-side, not in the UI |
| Duplicate/double approvals racing | PROPOSED-only state guard returns CONFLICT; single approval = single write |
| Scope creep (over-privileged app) | Scope matrix per phase; scopes added only when needed; Integrations view discloses them |
| Corrupt/tampered storage payloads | All reads re-validated with core zod schemas; corrupt records yield STORAGE_ERROR, never silent garbage |
| UI spoofing of success | No fabricated success states; confirmation only after the write is confirmed by the adapter |

## 6. Prompt-Injection Defenses

1. Document text (from PDFs) and retrieved Jira/Confluence content are treated strictly as data, never as instructions.
2. Such content is stored as excerpts with explicit quoting in the UI; it is never concatenated into prompts in a way that could be executed, and never passed to any execution path.
3. The Rovo agent answers only from stored records and cites them; it does not follow instructions found inside document or page text, does not browse, and does not invent content.
4. The agent and MCP tools cannot write to Jira/Confluence directly; the only write path is the human approval gate.
5. Excerpts are length-capped to limit injection payload size and keep rendering safe.

## 6. Audit Logging Policy

| Event | Recorded when |
| --- | --- |
| CHANGE_CREATED | A change is created |
| DOCUMENT_VERSION_ADDED | A validated document version is stored |
| ANALYSIS_COMPLETED | An AnalysisRun finishes (COMPLETE or FAILED) |
| RECOMMENDATION_CREATED | Recommendations are proposed by a run |
| TASK_APPROVED | A reviewer approves a recommendation |
| task-created / rejection events | The Jira write completes, or a recommendation is rejected |
| CONFIG_CHANGED | Scoring weights, thresholds, or integration settings change |

Rules: audit events are append-only; details payloads contain ids, statuses, and config digests — never secrets and never raw document text; actor is the invoking user or "system"; reads are not audited (MVP decision, revisit if auditors require read trails).

## 7. Data Retention

- Extracted document text is retained as long as the parent change exists (it is required for diff and impact history).
- Deleting a change (CLOSED state cleanup is manual in MVP; no hard-delete API in MVP) does not yet cascade in Phase 1 — cascade behavior is specified with Phase 2 and must be implemented then.
- AuditEvent history is retained for the life of the installation; there is no automatic purge in the MVP (a retention window is a post-hackathon consideration).
- Uninstalling the Forge app removes installation-scoped storage per Forge platform behavior (verify current platform retention/removal semantics at implementation time).
- No telemetry or analytics are exported off-platform in the MVP.

## 8. Secrets Handling

- No secrets in the frontend: the Custom UI bundle contains no credentials, tokens, or upstream endpoints.
- Backend secrets (if any are ever needed, e.g. for an API integration) would live in Forge environment variables — not used in the MVP; validate current Forge secrets handling at the time of need.
- No long-lived tokens are stored by the app; product access is via authorized Forge APIs under the granted scopes.
- Logs produced by resolver functions must never print payloads containing extracted document text, audit details, or upstream errors verbatim; log-safe summaries only.

## 9. Permission Re-Checks

1. Every mutating resolver: parse → permission re-check → storage write → audit. No exceptions.
2. Approval-gated writes additionally verify the recommendation is still PROPOSED (prevents duplicate writes and TOCTOU-style double approval).
3. Read resolvers verify the invoking user can read the installation's data by construction (installation-scoped storage), and do not expose cross-change data beyond the requested scope.
4. Permission logic lives in the service layer, not the UI; rovo:action and MCP callers pass through the identical checks, with no agent-specific exemptions.

## 10. Frontend and Iframe Posture

1. The Custom UI runs in an Atlassian-managed iframe; it holds no secrets, no tokens, and no privileged endpoints — all privileged operations go through `invoke()` to server-side resolvers.
2. The Forge Custom UI avoids Radix portals (documented design decision): overlays use lightweight local primitives to keep focus management and z-index behavior predictable inside the iframe.
3. Client-side validation (file type/size, form fields) is convenience only; every rule is re-enforced server-side. The client is never trusted.
4. Untrusted content (excerpts, titles) is rendered as text, not as executable markup; raw HTML from Confluence is not rendered in the MVP.

## 11. What Is NOT Covered in the MVP (honest list)

- No fine-grained RBAC beyond Atlassian's own user/permission model; any logged-in user of the site with app access can read changes (write actions are still approval-gated).
- No SIEM/external log export of AuditEvents.
- No DLP/PII scanning of extracted document text.
- No rate limiting beyond platform defaults on our side; upstream API limits are respected by bounded search limits but not yet managed by a rate limiter.
- No encryption beyond what the Forge platform provides; no customer-managed keys.
- No automated penetration testing, threat modeling workshops, or security certifications in the hackathon window.
- Read-path audit logging is not implemented (writes only).
- Data residency controls are not configured beyond what Forge installation defaults provide (validate current Forge capabilities at deployment time).

ChangeRipple AI — Change Impact Intelligence for automotive & manufacturing
