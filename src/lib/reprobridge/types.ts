// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Shared types & contracts
// Used by backend services, API routes and the frontend.
// The server NEVER trusts client-supplied identity/tenant fields.
// ═══════════════════════════════════════════════════════════════

import { z } from "zod";

// ── Enumerations (strings — SQLite portability, mirror Forge shapes) ──

export const CASE_STATUSES = [
  "NEW",
  "ANALYZING",
  "ANALYZED",
  "KIT_DRAFTED",
  "HANDED_OFF",
  "AWAITING_VERIFICATION",
  "RESOLVED",
  "REOPENED",
  "CLOSED",
] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const SEVERITIES = ["P1", "P2", "P3", "P4"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const KIT_STATUSES = ["DRAFT", "IN_REVIEW", "APPROVED", "REJECTED"] as const;
export type KitStatus = (typeof KIT_STATUSES)[number];

export const LINK_STATUSES = ["CREATED", "PR_LINKED", "FIX_VERSION_SET", "VERIFIED", "STALE"] as const;
export type LinkStatus = (typeof LINK_STATUSES)[number];

export const RESOLUTION_STATUSES = ["NOT_REQUESTED", "REQUESTED", "CONFIRMED", "REOPENED"] as const;
export type ResolutionStatus = (typeof RESOLUTION_STATUSES)[number];

export const DATA_SOURCES = ["USER", "SYNTHETIC_SEED"] as const;
export type DataSource = (typeof DATA_SOURCES)[number];

export const ERROR_CODES = [
  "VALIDATION",
  "PERMISSION",
  "NOT_FOUND",
  "INTEGRATION",
  "RATE_LIMIT",
  "STATE",
  "INTERNAL",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

// ── Evidence & analysis ─────────────────────────────────────────

export interface EvidenceQuote {
  quote: string;
  charStart: number; // -1 => not located verbatim in redacted text
  charEnd: number;
  source: string; // "TICKET" | "ANALYSIS_FACT" | "USER_NOTE"
  verified: boolean; // quote found verbatim in redacted ticket text
}

export interface ExtractedFact {
  field: string; // problem | expected | actual | browser | os | version | error | timestamp | request_id | ...
  value: string;
  evidence: EvidenceQuote[];
}

export interface Hypothesis {
  claim: string;
  reason: string;
  needsInfo: string;
}

export interface AnalysisLlmMeta {
  latencyMs: number;
  retried: boolean;
}

// ── Reproduction kit sections ───────────────────────────────────

export interface KitStep {
  id: string; // step_1, step_2, ...
  action: string;
  result: string;
  evidenceIds: string[]; // references EvidenceReference.id of the kit's case
  hypothesis: boolean;
}

export interface KitSections {
  summary: string;
  environment: {
    browser: string;
    os: string;
    version: string;
    other: string;
  };
  preconditions: string[];
  steps: KitStep[];
  expected: string;
  actual: string;
  errorSignatures: string[];
  unknowns: string[];
}

export interface ValidationError {
  section: string;
  message: string;
  stepId?: string;
}

export interface RevisionDTO {
  id: string;
  version: number;
  author: string;
  note: string;
  createdAt: string;
}

// ── API DTOs (transport shapes) ─────────────────────────────────

export interface EvidenceRefDTO {
  id: string;
  sourceType: string;
  quote: string;
  charStart: number;
  charEnd: number;
}

export interface AnalysisDTO {
  id: string;
  caseId: string;
  status: "COMPLETE" | "PARTIAL" | "FAILED";
  problemSummary: string;
  expectedBehavior: string;
  actualBehavior: string;
  facts: ExtractedFact[];
  hypotheses: Hypothesis[];
  missingFields: string[];
  errorSignatures: string[];
  environment: Record<string, string>;
  llmMeta: AnalysisLlmMeta;
  createdAt: string;
}

export interface KitDTO {
  id: string;
  caseId: string;
  caseKey: string;
  caseTitle: string;
  version: number;
  baseVersion: number;
  status: KitStatus;
  sections: KitSections;
  validationErrors: ValidationError[];
  approvedBy: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  revisions: RevisionDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface PrDTO {
  id: string;
  repo: string;
  prNumber: number;
  prUrl: string;
  title: string;
  state: "OPEN" | "MERGED" | "DECLINED";
  note: string;
  checkedAt: string;
}

export interface EngineeringLinkDTO {
  id: string;
  caseId: string;
  caseKey: string;
  caseTitle: string;
  kitId: string;
  kitStatus: KitStatus;
  bugRef: string;
  bugTitle: string;
  bugStatus: string;
  fixVersion: string | null;
  jiraIssueKey: string | null; // null => Jira integration not connected (honest state)
  jiraLinkedAt: string | null;
  linkStatus: LinkStatus;
  pullRequests: PrDTO[];
  createdAt: string;
}

export interface ResolutionDTO {
  caseId: string;
  caseKey: string;
  caseTitle: string;
  caseStatus: CaseStatus;
  kitId: string | null;
  bugRef: string | null;
  status: ResolutionStatus;
  requestedAt: string | null;
  confirmedAt: string | null;
  confirmedBy: string | null;
  confirmationNote: string;
  reopenedAt: string | null;
  reopenReason: string;
}

export interface DuplicateCandidateDTO {
  id: string;
  caseId: string;
  similarCaseId: string;
  similarCaseKey: string;
  similarCaseTitle: string;
  similarCaseStatus: CaseStatus;
  score: number;
  signals: {
    tokenJaccard: number;
    errorSignature: number;
    envOverlap: number;
    versionDistance: number;
    componentMatch: number;
  };
  confirmed: boolean;
  createdAt: string;
}

export interface AuditDTO {
  id: string;
  actor: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  outcome: string;
  correlationId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface CaseDTO {
  id: string;
  key: string;
  title: string;
  customer: string;
  severity: Severity;
  status: CaseStatus;
  product: string;
  productVersion: string;
  redactionCount: number;
  dataSource: DataSource;
  createdAt: string;
  updatedAt: string;
  analysis: AnalysisDTO | null;
  kits: { id: string; status: KitStatus; version: number; validationErrorCount: number }[];
  engineeringLink: { id: string; bugRef: string; linkStatus: LinkStatus; jiraIssueKey: string | null } | null;
  resolution: { status: ResolutionStatus } | null;
  duplicateCount: number;
}

export interface CaseDetailDTO extends Omit<CaseDTO, "kits" | "analysis" | "engineeringLink" | "resolution"> {
  rawText: string;
  redactedText: string;
  analysis: (AnalysisDTO & { evidence: EvidenceRefDTO[] }) | null;
  kits: KitDTO[];
  duplicates: DuplicateCandidateDTO[];
  engineeringLink: EngineeringLinkDTO | null;
  resolution: { status: ResolutionStatus } | null;
}

// ── Aggregations ────────────────────────────────────────────────

export interface OverviewDTO {
  totals: {
    cases: number;
    openCases: number;
    analyses: number;
    kits: number;
    approvedKits: number;
    handoffs: number;
    bugs: number;
    jiraLinkedBugs: number; // links where jiraIssueKey != null — real writes only
    resolvedCases: number;
    duplicatesConfirmed: number;
  };
  byStatus: { status: string; count: number }[];
  bySeverity: { severity: string; count: number }[];
  funnel: { stage: string; label: string; count: number }[];
  avgHoursToHandoff: number | null;
  recentAudit: AuditDTO[];
  demoDataPresent: boolean;
  integrations: Record<string, boolean>;
}

export interface AnalyticsDTO {
  casesByDay: { day: string; count: number }[];
  bySeverity: { severity: string; count: number }[];
  byStatus: { status: string; count: number }[];
  kitApprovalRate: number | null; // approved / (approved + rejected), null when no decisions yet
  topErrorSignatures: { signature: string; count: number }[];
  resolutionCounts: { status: string; count: number }[];
  avgHoursToHandoff: number | null;
  totals: OverviewDTO["totals"];
}

// ── Settings ────────────────────────────────────────────────────

export interface IntegrationConfigDTO {
  product: string;
  connected: boolean;
  config: Record<string, string>;
  updatedAt: string;
}

export interface SettingsDTO {
  integrations: IntegrationConfigDTO[];
  dataRetentionDays: number;
}

// ── Teamwork Graph (bonus — schema-gated enrichment) ────────────

export interface RelatedWorkItemDTO {
  key: string;
  title: string;
  type: string;
  status?: string;
}

export interface RelatedWorkResultDTO {
  ok: boolean;
  items: RelatedWorkItemDTO[];
  note?: string;
}

export interface GraphFieldDTO {
  name: string;
  args: { name: string; typeName: string }[];
  typeName: string;
  isList: boolean;
}

export interface DiscoveredSchemaDTO {
  queryTypeName: string;
  rootFields: { name: string; description?: string; typeName: string; isList: boolean; args: { name: string; typeName: string }[] }[];
  types: { name: string; fields: GraphFieldDTO[] }[];
  discoveredAt: string;
}

export interface TwgDiscoverResponse {
  discovered: boolean;
  error?: string;
  summary?: {
    queryTypeName: string;
    rootFieldNames: string[];
    introspectedTypes: { name: string; fieldCount: number }[];
    discoveredAt: string;
  };
  schema?: DiscoveredSchemaDTO;
}

// ── Assistant ───────────────────────────────────────────────────

export interface AssistantMessageDTO {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

// ── API error envelope ──────────────────────────────────────────

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string };
}

// ── Zod request schemas (server-side validation) ────────────────

export const CreateCaseSchema = z.object({
  title: z.string().min(6, "Title must be at least 6 characters").max(160),
  customer: z.string().max(120).default(""),
  severity: z.enum(SEVERITIES).default("P3"),
  product: z.string().max(80).default(""),
  productVersion: z.string().max(40).default(""),
  rawText: z.string().min(20, "Describe the reported problem (at least 20 characters)").max(20000),
});

export type CreateCaseInput = z.infer<typeof CreateCaseSchema>;

export const SaveKitSchema = z.object({
  baseVersion: z.number().int().min(1),
  note: z.string().max(500).default(""),
  sections: z.object({
    summary: z.string().max(2000).default(""),
    environment: z
      .object({
        browser: z.string().max(200).default(""),
        os: z.string().max(200).default(""),
        version: z.string().max(200).default(""),
        other: z.string().max(400).default(""),
      })
      .default({ browser: "", os: "", version: "", other: "" }),
    preconditions: z.array(z.string().max(400)).max(20).default([]),
    steps: z
      .array(
        z.object({
          id: z.string().max(40),
          action: z.string().max(1000).default(""),
          result: z.string().max(1000).default(""),
          evidenceIds: z.array(z.string().max(80)).max(20).default([]),
          hypothesis: z.boolean().default(false),
        })
      )
      .max(30)
      .default([]),
    expected: z.string().max(2000).default(""),
    actual: z.string().max(2000).default(""),
    errorSignatures: z.array(z.string().max(300)).max(15).default([]),
    unknowns: z.array(z.string().max(400)).max(15).default([]),
  }),
});

export type SaveKitInput = z.infer<typeof SaveKitSchema>;

export const RejectKitSchema = z.object({ reason: z.string().min(3).max(500) });

export const AddPrSchema = z.object({
  repo: z.string().min(1).max(200),
  prNumber: z.number().int().min(1).max(1000000),
  title: z.string().max(300).default(""),
  prUrl: z.string().max(500).default(""),
});

export const UpdatePrSchema = z.object({
  state: z.enum(["OPEN", "MERGED", "DECLINED"]),
  note: z.string().max(500).default(""),
});

export const UpdateLinkSchema = z.object({
  bugStatus: z.enum(["OPEN", "IN_PROGRESS", "FIXED"]).optional(),
  fixVersion: z.string().max(60).optional(),
});

export const ResolutionActionSchema = z.object({
  action: z.enum(["request", "confirm", "reopen"]),
  confirmedBy: z.string().max(120).optional(),
  note: z.string().max(500).optional(),
});

export const SettingsPutSchema = z.object({
  product: z.enum(["jira", "jsm", "bitbucket", "confluence", "ai", "teamwork"]),
  config: z.record(z.string(), z.string().max(300)).default({}),
  dataRetentionDays: z.number().int().min(30).max(365).optional(),
});

export const AssistantPostSchema = z.object({
  message: z.string().min(1).max(4000),
  threadId: z.string().max(80).default("default"),
});
