"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — @forge/bridge MOCK (PREVIEW BUILDS ONLY!)
//
// This module replaces @forge/bridge in a dedicated preview build
// (vite.config.preview.ts aliases "@forge/bridge" here) so the UI
// can be rendered and visually verified OUTSIDE Atlassian with
// realistic demo data. It is NEVER imported by the production
// bundle — the production build keeps the real bridge.
// ═══════════════════════════════════════════════════════════════

const NOW = new Date().toISOString();
const iso = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString();

const ok = (data: unknown) => ({ ok: true, data });

const AUDIT = [
  { id: "a1", actor: "user", action: "CASE_CREATED", entityType: "case", entityId: "RB-14", outcome: "OK", correlationId: "corr-0f31a9", details: {}, createdAt: iso(12) },
  { id: "a2", actor: "ai", action: "ANALYSIS_COMPLETED", entityType: "case", entityId: "RB-12", outcome: "PARTIAL", correlationId: "corr-0f31a8", details: {}, createdAt: iso(47) },
  { id: "a3", actor: "user", action: "KIT_APPROVED", entityType: "kit", entityId: "kit-9", outcome: "OK", correlationId: "corr-0f31a7", details: {}, createdAt: iso(88) },
  { id: "a4", actor: "system", action: "JIRA_BUG_CREATED", entityType: "link", entityId: "lnk-4", outcome: "OK", correlationId: "corr-0f31a6", details: {}, createdAt: iso(95) },
  { id: "a5", actor: "user", action: "RESOLUTION_CONFIRMED", entityType: "case", entityId: "RB-9", outcome: "OK", correlationId: "corr-0f31a5", details: {}, createdAt: iso(240) },
];

const FACTS = [
  {
    field: "problem",
    value: "Checkout API returns HTTP 500 for EU customers on payment confirmation",
    evidence: [
      { quote: "Checkout fails with 500 for EU users", charStart: 0, charEnd: 37, source: "TICKET", verified: true },
      { quote: "error 500 in the logs", charStart: 240, charEnd: 261, source: "TICKET", verified: true },
    ],
  },
  {
    field: "browser",
    value: "Chrome 120",
    evidence: [{ quote: "Chrome 120.0.6099", charStart: 120, charEnd: 137, source: "TICKET", verified: true }],
  },
  {
    field: "version",
    value: "10.2.1",
    evidence: [{ quote: "version 10.2.1", charStart: 60, charEnd: 74, source: "TICKET", verified: true }],
  },
  {
    field: "os",
    value: "macOS Sonoma",
    evidence: [{ quote: "on macOS Sonoma", charStart: 90, charEnd: 105, source: "TICKET", verified: true }],
  },
];

const ANALYSIS = {
  id: "an-1",
  caseId: "case-1",
  status: "PARTIAL" as const,
  problemSummary: "EU customers hit HTTP 500 during checkout payment confirmation; the failure correlates with the EU payment gateway routing added in 10.2.x.",
  expectedBehavior: "Checkout completes and the order confirmation appears within 3 seconds.",
  actualBehavior: "Payment confirmation returns HTTP 500 with error id E-5011; the order is left in PENDING.",
  facts: FACTS,
  hypotheses: [
    { claim: "The EU gateway adapter times out because the new retry budget is misconfigured", reason: "500s cluster in the 2s window after gateway handoff", needsInfo: "Gateway timeout + retry budget config from 10.2.1" },
    { claim: "Currency rounding throws on VAT-inclusive totals", reason: "Failures only occur for EUR/GBP orders", needsInfo: "A failing order payload + server stacktrace" },
  ],
  missingFields: ["request_id", "stacktrace"],
  errorSignatures: ["HTTP 500 E-5011", "gateway handoff timeout"],
  environment: { browser: "Chrome 120", os: "macOS Sonoma", version: "10.2.1" },
  llmMeta: { latencyMs: 1840, retried: false },
  createdAt: iso(45),
  evidence: [
    { id: "E-1", sourceType: "TICKET", quote: "Checkout fails with 500 for EU users", charStart: 0, charEnd: 37 },
    { id: "E-2", sourceType: "TICKET", quote: "error 500 in the logs", charStart: 240, charEnd: 261 },
    { id: "E-3", sourceType: "TICKET", quote: "Chrome 120.0.6099", charStart: 120, charEnd: 137 },
  ],
};

const KIT_SECTIONS = {
  summary: "Reproduce the EU checkout 500 by placing a EUR order with VAT-inclusive pricing on 10.2.1.",
  environment: { browser: "Chrome 120", os: "macOS Sonoma", version: "10.2.1", other: "EU region store" },
  preconditions: ["Store configured with EUR currency", "Payment gateway set to EU adapter", "User signed in with a saved address"],
  steps: [
    { id: "step_1", action: "Sign in and add an EUR-priced item to the cart", result: "Cart shows the item with VAT-inclusive total", evidenceIds: ["E-1"], hypothesis: false },
    { id: "step_2", action: "Proceed to checkout and confirm payment", result: "Request to /api/v2/checkout/confirm returns HTTP 500 (E-5011)", evidenceIds: ["E-2"], hypothesis: false },
    { id: "step_3", action: "Repeat with USD currency", result: "USD orders succeed — isolates the failure to EUR totals", evidenceIds: [], hypothesis: true },
  ],
  expected: "Order confirmation renders within 3 seconds and the order moves to PLACED.",
  actual: "HTTP 500 E-5011 is returned and the order stays PENDING.",
  errorSignatures: ["HTTP 500 E-5011", "gateway handoff timeout"],
  unknowns: ["Whether the gateway timeout is regional or account-specific"],
};

const KIT = {
  id: "kit-9",
  caseId: "case-1",
  caseKey: "RB-14",
  caseTitle: "Checkout fails with 500 for EU users",
  version: 2,
  baseVersion: 2,
  status: "IN_REVIEW" as const,
  sections: KIT_SECTIONS,
  validationErrors: [],
  approvedBy: null,
  approvedAt: null,
  rejectionReason: null,
  revisions: [{ id: "rev-2", version: 2, author: "user", note: "Added USD control step", createdAt: iso(30) }],
  createdAt: iso(60),
  updatedAt: iso(30),
};

const CASE_SUMMARY_BASE = {
  customer: "Acme Corp",
  product: "Jira Cloud",
  productVersion: "10.2.1",
  redactionCount: 2,
  createdAt: iso(120),
  updatedAt: iso(15),
};

const CASES = [
  {
    id: "case-1", key: "RB-14", title: "Checkout fails with 500 for EU users",
    severity: "P3" as const, status: "KIT_DRAFTED" as const, dataSource: "USER" as const,
    ...CASE_SUMMARY_BASE,
    analysis: { ...ANALYSIS, evidence: undefined } as never,
    kits: [{ id: "kit-9", status: "IN_REVIEW" as const, version: 2, validationErrorCount: 0 }],
    engineeringLink: null,
    resolution: null,
    duplicateCount: 1,
  },
  {
    id: "case-2", key: "RB-13", title: "Dashboard widgets render blank after upgrade",
    severity: "P2" as const, status: "ANALYZED" as const, dataSource: "SYNTHETIC_SEED" as const,
    ...CASE_SUMMARY_BASE,
    analysis: { ...ANALYSIS, id: "an-2", status: "COMPLETE" as const, missingFields: [] } as never,
    kits: [],
    engineeringLink: null,
    resolution: null,
    duplicateCount: 0,
  },
  {
    id: "case-3", key: "RB-9", title: "Email notifications delayed for JSM agents",
    severity: "P4" as const, status: "RESOLVED" as const, dataSource: "USER" as const,
    ...CASE_SUMMARY_BASE,
    analysis: { ...ANALYSIS, id: "an-3", status: "COMPLETE" as const, missingFields: [] } as never,
    kits: [{ id: "kit-5", status: "APPROVED" as const, version: 1, validationErrorCount: 0 }],
    engineeringLink: { id: "lnk-4", bugRef: "BUG-221", linkStatus: "VERIFIED" as const, jiraIssueKey: "BUG-221" },
    resolution: { status: "CONFIRMED" as const },
    duplicateCount: 0,
  },
];

const CASE_DETAIL = {
  id: "case-1", key: "RB-14", title: "Checkout fails with 500 for EU users",
  customer: "Acme Corp", severity: "P3" as const, status: "KIT_DRAFTED" as const,
  product: "Jira Cloud", productVersion: "10.2.1", redactionCount: 2,
  dataSource: "USER" as const, createdAt: iso(120), updatedAt: iso(15),
  rawText: "Checkout fails with 500 for EU users.\n\nSince we upgraded to version 10.2.1, every EUR order fails at payment confirmation with error 500 in the logs. Tested on macOS Sonoma in Chrome 120.0.6099. USD orders work fine.",
  redactedText: "Checkout fails with 500 for EU users.\n\nSince we upgraded to version 10.2.1, every EUR order fails at payment confirmation with error 500 in the logs. Tested on macOS Sonoma in Chrome 120.0.6099. USD orders work fine.",
  analysis: ANALYSIS,
  kits: [KIT],
  duplicates: [
    {
      id: "dup-1", caseId: "case-1", similarCaseId: "case-7", similarCaseKey: "RB-11",
      similarCaseTitle: "Payment confirmation 500 for EUR orders", similarCaseStatus: "ANALYZED" as const,
      score: 0.78,
      signals: { tokenJaccard: 0.71, errorSignature: 0.9, envOverlap: 0.6, versionDistance: 0.4, componentMatch: 1 },
      confirmed: false, createdAt: iso(40),
    },
  ],
  engineeringLink: null,
  resolution: null,
};

const ENGINEERING_LINKS = [
  {
    id: "lnk-4", caseId: "case-3", caseKey: "RB-9", caseTitle: "Email notifications delayed for JSM agents",
    kitId: "kit-5", kitStatus: "APPROVED" as const, bugRef: "BUG-221", bugTitle: "JSM notification queue backpressure",
    bugStatus: "FIXED" as const, fixVersion: "10.2.3", jiraIssueKey: "BUG-221", jiraLinkedAt: iso(300),
    linkStatus: "VERIFIED" as const,
    pullRequests: [
      { id: "pr-1", repo: "acme/web-app", prNumber: 482, prUrl: "https://bitbucket.org/acme/web-app/pull-requests/482", title: "Fix notification queue backpressure", state: "MERGED" as const, note: "Shipped in 10.2.3", checkedAt: iso(200) },
    ],
    createdAt: iso(320),
  },
  {
    id: "lnk-6", caseId: "case-1", caseKey: "RB-14", caseTitle: "Checkout fails with 500 for EU users",
    kitId: "kit-9", kitStatus: "IN_REVIEW" as const, bugRef: "BUG-238", bugTitle: "EU checkout 500 on VAT totals",
    bugStatus: "IN_PROGRESS" as const, fixVersion: null, jiraIssueKey: null, jiraLinkedAt: null,
    linkStatus: "CREATED" as const, pullRequests: [], createdAt: iso(20),
  },
];

const RESOLUTIONS = [
  {
    caseId: "case-3", caseKey: "RB-9", caseTitle: "Email notifications delayed for JSM agents",
    caseStatus: "RESOLVED" as const, kitId: "kit-5", bugRef: "BUG-221", status: "CONFIRMED" as const,
    requestedAt: iso(260), confirmedAt: iso(240), confirmedBy: "Priya (CSM)",
    confirmationNote: "Customer confirmed notifications flow within seconds on 10.2.3.",
    reopenedAt: null, reopenReason: "",
  },
  {
    caseId: "case-1", caseKey: "RB-14", caseTitle: "Checkout fails with 500 for EU users",
    caseStatus: "KIT_DRAFTED" as const, kitId: "kit-9", bugRef: null, status: "NOT_REQUESTED" as const,
    requestedAt: null, confirmedAt: null, confirmedBy: null, confirmationNote: "",
    reopenedAt: null, reopenReason: "",
  },
];

const OVERVIEW = {
  totals: { cases: 3, openCases: 2, analyses: 3, kits: 2, approvedKits: 1, handoffs: 1, bugs: 1, jiraLinkedBugs: 1, resolvedCases: 1, duplicatesConfirmed: 0 },
  byStatus: [
    { status: "KIT_DRAFTED", count: 1 }, { status: "ANALYZED", count: 1 }, { status: "RESOLVED", count: 1 },
  ],
  bySeverity: [{ severity: "P2", count: 1 }, { severity: "P3", count: 1 }, { severity: "P4", count: 1 }],
  funnel: [
    { stage: "captured", label: "Captured", count: 3 },
    { stage: "analyzed", label: "AI analysed", count: 3 },
    { stage: "kit_drafted", label: "Kits drafted", count: 2 },
    { stage: "handed_off", label: "Handed off", count: 1 },
    { stage: "resolved", label: "Verified resolved", count: 1 },
  ],
  avgHoursToHandoff: 5.2,
  recentAudit: AUDIT,
  demoDataPresent: true,
  integrations: { ai: false, jira: false, jsm: false, bitbucket: false, confluence: false, teamwork: false },
};

const ANALYTICS = {
  casesByDay: Array.from({ length: 14 }, (_, i) => ({ day: `Day ${i + 1}`, count: Math.max(0, Math.round(2 + 2 * Math.sin(i / 1.6))) })),
  bySeverity: OVERVIEW.bySeverity,
  byStatus: OVERVIEW.byStatus,
  kitApprovalRate: 0.75,
  topErrorSignatures: [
    { signature: "HTTP 500 E-5011", count: 6 },
    { signature: "gateway handoff timeout", count: 3 },
    { signature: "widget render null", count: 2 },
  ],
  resolutionCounts: [{ status: "CONFIRMED", count: 1 }, { status: "NOT_REQUESTED", count: 2 }],
  avgHoursToHandoff: 5.2,
  totals: OVERVIEW.totals,
};

const SETTINGS = {
  integrations: [
    { product: "ai", connected: false, config: { provider: "unset" }, updatedAt: iso(600) },
    { product: "jira", connected: false, config: {}, updatedAt: iso(600) },
    { product: "jsm", connected: false, config: {}, updatedAt: iso(600) },
    { product: "bitbucket", connected: false, config: {}, updatedAt: iso(600) },
    { product: "confluence", connected: false, config: {}, updatedAt: iso(600) },
    { product: "teamwork", connected: false, config: {}, updatedAt: iso(600) },
  ],
  dataRetentionDays: 90,
};

const ASSISTANT_MESSAGES = [
  { id: "m1", role: "assistant" as const, content: "Hi! I'm the ReproBridge assistant. Ask me about any case — e.g. “summarise RB-14”.", createdAt: iso(30) },
];

// Route-key → envelope. Payload is accepted but mocked deterministically.
export async function invoke(routeKey: string): Promise<unknown> {
  switch (routeKey) {
    case "health": return ok({ ok: true, service: "mock" });
    case "overview.get": return ok(OVERVIEW);
    case "analytics.get": return ok(ANALYTICS);
    case "cases.list": return ok({ items: CASES, total: CASES.length, page: 1, pageSize: 50 });
    case "cases.get": return ok(CASE_DETAIL);
    case "cases.create": return ok(CASES[0]);
    case "cases.analyze": return ok({ analysis: { ...ANALYSIS, evidence: ANALYSIS.evidence }, redactionFindings: [{ type: "email", count: 2 }] });
    case "cases.delete": return ok({ deleted: true });
    case "duplicates.scan": return ok({ candidates: CASE_DETAIL.duplicates });
    case "duplicates.confirm": return ok(CASE_DETAIL.duplicates[0]);
    case "kits.create": return ok(KIT);
    case "kits.save": return ok(KIT);
    case "kits.submit": return ok(KIT);
    case "kits.approve": return ok({ ...KIT, status: "APPROVED", approvedBy: "You", approvedAt: NOW });
    case "kits.reject": return ok({ ...KIT, status: "REJECTED" });
    case "kits.handoff": return ok({ link: ENGINEERING_LINKS[1] });
    case "engineering.list": return ok({ items: ENGINEERING_LINKS });
    case "engineering.update": return ok(ENGINEERING_LINKS[1]);
    case "engineering.addPR": return ok(ENGINEERING_LINKS[1]);
    case "prs.update": return ok(ENGINEERING_LINKS[0].pullRequests[0]);
    case "resolution.list": return ok({ items: RESOLUTIONS });
    case "resolution.action": return ok(RESOLUTIONS[0]);
    case "audit.get": return ok({ items: AUDIT, total: AUDIT.length, page: 1, pageSize: 60 });
    case "settings.get": return ok(SETTINGS);
    case "settings.put": return ok(SETTINGS);
    case "assistant.get": return ok({ messages: ASSISTANT_MESSAGES });
    case "assistant.ask": return ok({
      user: { id: "u2", role: "user", content: "mock question", createdAt: NOW },
      reply: { id: "m2", role: "assistant", content: "This is a preview-mode mock reply. RB-14 is the EU checkout 500 — analysis is PARTIAL, missing request_id and stacktrace.", createdAt: NOW },
    });
    case "assistant.clear": return ok({ ok: true });
    case "demo.action": return ok({ created: [{ key: "RB-91", id: "d1" }], skipped: 0, deleted: 0 });
    case "teamwork.related": return ok({ ok: false, items: [], note: "Teamwork Graph is not enabled for this site (preview mock)." });
    case "teamwork.discover": return ok({ discovered: false, error: "Teamwork Graph introspection unavailable (preview mock)." });
    default: return ok({});
  }
}

export default { invoke };
