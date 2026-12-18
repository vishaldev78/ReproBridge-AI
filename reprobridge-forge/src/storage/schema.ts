// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Storage row types (Forge edition)
//
// Mirrors the Prisma data model 1:1 (same entity names, same
// fields) so the service layer is byte-compatible between the
// local preview harness (Prisma/SQLite) and the Forge app (KVS).
//
// DateTime fields are materialized as JS Date objects on read;
// persisted as ISO-8601 strings inside KVS JSON.
//
// Honesty invariants carried over from the schema:
//   - Every SupportCase carries dataSource (USER | SYNTHETIC_SEED)
//   - EngineeringLink.jiraIssueKey stays null until a REAL Jira
//     write happens (never faked)
//   - ResolutionRecord is confirmed only by explicit human input
// ═══════════════════════════════════════════════════════════════

export type CaseStatus =
  | "NEW" | "ANALYZING" | "ANALYZED" | "KIT_DRAFTED" | "HANDED_OFF"
  | "AWAITING_VERIFICATION" | "RESOLVED" | "REOPENED" | "CLOSED";

export interface SupportCase {
  id: string;
  key: string; // e.g. SUP-1042 (unique)
  title: string;
  customer: string;
  severity: string; // P1 | P2 | P3 | P4
  status: CaseStatus;
  product: string;
  productVersion: string;
  rawText: string;
  normalizedText: string;
  redactedText: string;
  redactionCount: number;
  dataSource: "USER" | "SYNTHETIC_SEED";
  createdAt: Date;
  updatedAt: Date;
  // Populated by the db layer when included/selected. Like the Prisma
  // generated types, these are typed non-optional (services rely on the
  // include), but are absent at runtime unless requested.
  analyses: CaseAnalysis[];
  kits: ReproductionKit[];
  duplicateSources: DuplicateCandidate[];
  duplicateTargets: DuplicateCandidate[];
  evidence: EvidenceReference[];
  engineeringLink: EngineeringLink | null;
  resolution: ResolutionRecord | null;
  _count?: { duplicateSources: number };
}

export type AnalysisStatus = "COMPLETE" | "PARTIAL" | "FAILED";

export interface CaseAnalysis {
  id: string;
  caseId: string;
  status: AnalysisStatus;
  problemSummary: string;
  expectedBehavior: string;
  actualBehavior: string;
  factsJson: string; // ExtractedFact[]
  hypothesesJson: string; // Hypothesis[]
  missingFieldsJson: string; // string[]
  errorSignaturesJson: string; // string[]
  environmentJson: string; // Record<string,string>
  llmMetaJson: string; // { latencyMs, retried }
  createdAt: Date;
  case: SupportCase;
}

export type EvidenceSourceType = "TICKET" | "ANALYSIS_FACT" | "USER_NOTE";

export interface EvidenceReference {
  id: string; // human-readable: ev_<short>
  caseId: string;
  sourceType: EvidenceSourceType;
  quote: string;
  charStart: number; // -1 => quote not located verbatim (shown unanchored)
  charEnd: number;
  createdAt: Date;
  case: SupportCase;
}

export type KitStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "REJECTED";

export interface ReproductionKit {
  id: string;
  caseId: string;
  version: number;
  baseVersion: number; // optimistic-lock anchor for client saves
  status: KitStatus;
  sectionsJson: string; // KitSections
  validationErrorsJson: string; // ValidationError[]
  approvedBy: string | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  case: SupportCase;
  revisions: KitRevision[];
  handoff: EngineeringLink | null;
}

export interface KitRevision {
  id: string;
  kitId: string;
  version: number;
  sectionsJson: string;
  author: string; // "ai-draft" | "user"
  note: string;
  createdAt: Date;
  kit: ReproductionKit;
}

export interface DuplicateCandidate {
  id: string;
  caseId: string;
  similarCaseId: string;
  score: number;
  signalsJson: string; // ScoreSignals breakdown (display-only ranking signal)
  confirmed: boolean;
  createdAt: Date;
  case: SupportCase;
  similarCase: SupportCase;
}

export type LinkStatus = "CREATED" | "PR_LINKED" | "FIX_VERSION_SET" | "VERIFIED" | "STALE";

export interface EngineeringLink {
  id: string;
  caseId: string; // unique — one link per case
  kitId: string; // unique
  bugRef: string; // internal bug id, e.g. ENG-101
  bugTitle: string;
  bugStatus: string; // OPEN | IN_PROGRESS | FIXED
  fixVersion: string | null; // set manually by engineer (user-recorded fact)
  jiraIssueKey: string | null; // null until a REAL Jira issue exists — never faked
  jiraLinkedAt: Date | null;
  linkStatus: LinkStatus;
  createdByIdempotency: string; // kitId-based, blocks duplicate handoff
  createdAt: Date;
  updatedAt: Date;
  case: SupportCase;
  kit: ReproductionKit;
  pullRequests: PullRequestLink[];
}

export interface PullRequestLink {
  id: string;
  engineeringLinkId: string;
  repo: string;
  prNumber: number;
  prUrl: string;
  title: string;
  state: string; // OPEN | MERGED | DECLINED (user-recorded until Bitbucket integration is live)
  note: string;
  checkedAt: Date;
  engineering: EngineeringLink;
}

export type ResolutionStatus = "NOT_REQUESTED" | "REQUESTED" | "CONFIRMED" | "REOPENED";

export interface ResolutionRecord {
  id: string;
  caseId: string; // unique
  status: ResolutionStatus;
  requestedAt: Date | null;
  confirmedAt: Date | null;
  confirmedBy: string | null;
  confirmationNote: string;
  reopenedAt: Date | null;
  reopenReason: string;
  case: SupportCase;
}

export interface AuditEvent {
  id: string;
  actor: string; // user | ai | system
  action: string;
  entityType: string | null;
  entityId: string | null;
  outcome: string; // OK | PARTIAL | ERROR
  correlationId: string;
  detailsJson: string;
  createdAt: Date;
}

export interface IntegrationConfig {
  id: string;
  product: string; // jira | jsm | bitbucket | confluence | ai | teamwork
  connected: boolean;
  configJson: string;
  updatedAt: Date;
}

export interface AssistantMessage {
  id: string;
  threadId: string;
  role: string; // user | assistant
  content: string;
  createdAt: Date;
}

// Relation metadata: how the db layer resolves include/select.
// `many` = has-many via target.fk === this.id; `one` = has-one via
// target.fk === this.id (null when absent).
export const MODEL_RELATIONS = {
  supportCase: {
    analyses: { model: "caseAnalysis", kind: "many", fk: "caseId" },
    kits: { model: "reproductionKit", kind: "many", fk: "caseId" },
    duplicateSources: { model: "duplicateCandidate", kind: "many", fk: "caseId" },
    duplicateTargets: { model: "duplicateCandidate", kind: "many", fk: "similarCaseId" },
    evidence: { model: "evidenceReference", kind: "many", fk: "caseId" },
    engineeringLink: { model: "engineeringLink", kind: "one", fk: "caseId" },
    resolution: { model: "resolutionRecord", kind: "one", fk: "caseId" },
  },
  caseAnalysis: {
    case: { model: "supportCase", kind: "one", fk: "caseId", self: true },
  },
  evidenceReference: {
    case: { model: "supportCase", kind: "one", fk: "caseId", self: true },
  },
  reproductionKit: {
    case: { model: "supportCase", kind: "one", fk: "caseId", self: true },
    revisions: { model: "kitRevision", kind: "many", fk: "kitId" },
    handoff: { model: "engineeringLink", kind: "one", fk: "kitId" },
  },
  kitRevision: {
    kit: { model: "reproductionKit", kind: "one", fk: "kitId", self: true },
  },
  duplicateCandidate: {
    case: { model: "supportCase", kind: "one", fk: "caseId", self: true },
    similarCase: { model: "supportCase", kind: "one", fk: "similarCaseId", self: true },
  },
  engineeringLink: {
    case: { model: "supportCase", kind: "one", fk: "caseId", self: true },
    kit: { model: "reproductionKit", kind: "one", fk: "kitId", self: true },
    pullRequests: { model: "pullRequestLink", kind: "many", fk: "engineeringLinkId" },
  },
  pullRequestLink: {
    engineering: { model: "engineeringLink", kind: "one", fk: "engineeringLinkId", self: true },
  },
  resolutionRecord: {
    case: { model: "supportCase", kind: "one", fk: "caseId", self: true },
  },
  auditEvent: {},
  integrationConfig: {},
  assistantMessage: {},
} as const;

export type ModelName = keyof typeof MODEL_RELATIONS;

export const MODEL_NAMES: ModelName[] = [
  "supportCase", "caseAnalysis", "evidenceReference", "reproductionKit",
  "kitRevision", "duplicateCandidate", "engineeringLink", "pullRequestLink",
  "resolutionRecord", "auditEvent", "integrationConfig", "assistantMessage",
];

// Unique lookup keys per model (beyond `id`) — used by findUnique.
export const MODEL_UNIQUE_KEYS: Record<ModelName, string[]> = {
  supportCase: ["key"],
  caseAnalysis: [],
  evidenceReference: [],
  reproductionKit: [],
  kitRevision: [],
  duplicateCandidate: [],
  engineeringLink: ["caseId", "kitId", "createdByIdempotency"],
  pullRequestLink: [],
  resolutionRecord: ["caseId"],
  auditEvent: [],
  integrationConfig: ["product"],
  assistantMessage: [],
};

// Prisma @default emulation — exact mirror of the harness schema's column
// defaults (see prisma/schema.prisma). The KVS adapter applies these on
// create AND on load, so services behave identically to Prisma and any
// legacy rows written before this change self-heal on first read.
export const MODEL_DEFAULTS: Record<ModelName, Record<string, unknown>> = {
  supportCase: {
    customer: "",
    severity: "P3",
    status: "NEW",
    product: "",
    productVersion: "",
    normalizedText: "",
    redactedText: "",
    redactionCount: 0,
    dataSource: "USER",
  },
  caseAnalysis: {
    status: "PARTIAL",
    problemSummary: "",
    expectedBehavior: "",
    actualBehavior: "",
    factsJson: "[]",
    hypothesesJson: "[]",
    missingFieldsJson: "[]",
    errorSignaturesJson: "[]",
    environmentJson: "{}",
    llmMetaJson: "{}",
  },
  evidenceReference: { sourceType: "TICKET", charStart: -1, charEnd: -1 },
  reproductionKit: {
    version: 1,
    baseVersion: 0,
    status: "DRAFT",
    sectionsJson: "{}",
    validationErrorsJson: "[]",
  },
  kitRevision: { author: "user", note: "" },
  duplicateCandidate: { signalsJson: "{}", confirmed: false },
  engineeringLink: { bugStatus: "OPEN", linkStatus: "CREATED" },
  pullRequestLink: { prUrl: "", title: "", state: "OPEN", note: "" },
  resolutionRecord: { status: "NOT_REQUESTED", confirmationNote: "", reopenReason: "" },
  auditEvent: { actor: "system", outcome: "OK", detailsJson: "{}" },
  integrationConfig: { connected: false, configJson: "{}" },
  assistantMessage: { threadId: "default" },
};
