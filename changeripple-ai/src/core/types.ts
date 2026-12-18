import { z } from "zod";

// ─────────────────────────────────────────────────────────────────
// ChangeRipple AI — shared domain core (framework-free, testable).
// This file is the single source of truth for entity shapes,
// controlled vocabularies and zod validation schemas. It is used by:
//   - Forge resolver functions (production target)
//   - Next.js local preview harness (sandbox)
// Dates are serialized as ISO strings in all DTOs so the core stays
// JSON-safe across runtimes.
// ─────────────────────────────────────────────────────────────────

// ─── Controlled vocabularies ───

export const CHANGE_STATUSES = [
  "DRAFT",
  "IN_REVIEW",
  "ANALYZED",
  "APPROVED",
  "CLOSED",
] as const;
export type ChangeStatus = (typeof CHANGE_STATUSES)[number];

export const CHANGE_CATEGORIES = [
  "DIMENSIONAL",
  "MATERIAL",
  "PROCESS",
  "PERFORMANCE",
  "COMPLIANCE",
  "SUPPLIER",
] as const;
export type ChangeCategory = (typeof CHANGE_CATEGORIES)[number];

export const RISK_LEVELS = ["HIGH", "MEDIUM", "LOW"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const SEVERITIES = ["DIRECT", "INDIRECT"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const IMPACT_ENTITY_TYPES = ["jira.issue", "confluence.page"] as const;
export type ImpactEntityType = (typeof IMPACT_ENTITY_TYPES)[number];

export const EVIDENCE_SOURCE_TYPES = [
  "jira.issue",
  "confluence.page",
  "document",
] as const;
export type EvidenceSourceType = (typeof EVIDENCE_SOURCE_TYPES)[number];

export const RELATIONSHIP_TYPES = [
  "RELATES_TO",
  "BLOCKS",
  "TESTS",
  "SPECIFIES",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const ACTION_TYPES = [
  "CREATE_JIRA_REVIEW_TASK",
  "UPDATE_CONFLUENCE_PAGE",
] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export const RECOMMENDATION_STATUSES = [
  "PROPOSED",
  "APPROVED",
  "REJECTED",
  "CREATED",
] as const;
export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];

export const ANALYSIS_STATUSES = ["RUNNING", "COMPLETE", "FAILED"] as const;
export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

export const DATA_SOURCES = ["USER", "SYNTHETIC_SEED"] as const;
export type DataSource = (typeof DATA_SOURCES)[number];

// ─── Entity DTOs (serializable) ───

export interface ChangeRecordDTO {
  id: string;
  title: string;
  description: string;
  supplierName: string;
  componentId: string;
  category: ChangeCategory;
  effectiveDate: string;
  status: ChangeStatus;
  dataSource: DataSource;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentVersionDTO {
  id: string;
  changeId: string;
  version: string;
  fileName: string;
  extractedText: string;
  createdAt: string;
}

export interface EvidenceReferenceDTO {
  id: string;
  changeId: string;
  sourceType: EvidenceSourceType;
  sourceId: string;
  sourceTitle: string;
  excerpt: string;
  relevanceReason: string;
  createdAt: string;
}

export interface ImpactNodeDTO {
  id: string;
  changeId: string;
  entityType: ImpactEntityType;
  externalId: string;
  label: string;
  severity: Severity;
  confidence: number;
  /** Last verified time for this impact result (ISO string). */
  lastCheckedAt: string;
}

export interface ImpactEdgeDTO {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationshipType: RelationshipType;
  explanation: string;
}

export interface AnalysisRunDTO {
  id: string;
  changeId: string;
  status: AnalysisStatus;
  riskLevel: RiskLevel;
  confidence: number;
  /** JSON-encoded string array of transparent warnings. */
  warnings: string;
  generatedAt: string;
}

export interface ActionRecommendationDTO {
  id: string;
  analysisId: string;
  actionType: ActionType;
  title: string;
  description: string;
  owner: string;
  status: RecommendationStatus;
  jiraIssueKey: string | null;
  createdAt: string;
}

export interface AuditEventDTO {
  id: string;
  changeId: string | null;
  actor: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface IntegrationConfigDTO {
  id: string;
  product: string;
  enabled: boolean;
  configuration: string;
  updatedAt: string;
}

// ─── Zod validation schemas ───

export const changeRecordSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  description: z.string().max(4000),
  supplierName: z.string().min(1).max(120),
  componentId: z.string().min(1).max(60),
  category: z.enum(CHANGE_CATEGORIES),
  effectiveDate: z.string().min(8),
  status: z.enum(CHANGE_STATUSES),
  dataSource: z.enum(DATA_SOURCES),
  createdAt: z.string().min(8),
  updatedAt: z.string().min(8),
});

export const documentVersionSchema = z.object({
  id: z.string().min(1).max(64),
  changeId: z.string().min(1).max(64),
  version: z.string().min(1).max(20),
  fileName: z.string().min(1).max(255),
  extractedText: z.string().max(200_000),
  createdAt: z.string().min(8),
});

export const analysisRunSchema = z.object({
  id: z.string().min(1).max(64),
  changeId: z.string().min(1).max(64),
  status: z.enum(ANALYSIS_STATUSES),
  riskLevel: z.enum(RISK_LEVELS),
  confidence: z.number().min(0).max(1),
  warnings: z.string().max(4000),
  generatedAt: z.string().min(8),
});

export const impactNodeSchema = z.object({
  id: z.string().min(1).max(64),
  changeId: z.string().min(1).max(64),
  entityType: z.enum(IMPACT_ENTITY_TYPES),
  externalId: z.string().min(1).max(120),
  label: z.string().min(1).max(200),
  severity: z.enum(SEVERITIES),
  confidence: z.number().min(0).max(1),
  lastCheckedAt: z.string().min(8),
});

export const actionRecommendationSchema = z.object({
  id: z.string().min(1).max(64),
  analysisId: z.string().min(1).max(64),
  actionType: z.enum(ACTION_TYPES),
  title: z.string().min(1).max(200),
  description: z.string().max(2000),
  owner: z.string().max(120),
  status: z.enum(RECOMMENDATION_STATUSES),
  jiraIssueKey: z.string().max(30).nullable(),
  createdAt: z.string().min(8),
});

/** Input contract for the getChanges resolver / API route. */
export const getChangesInputSchema = z.object({
  status: z.enum(CHANGE_STATUSES).optional(),
});
export type GetChangesInput = z.infer<typeof getChangesInputSchema>;

// ─── Dashboard view models ───

export interface DashboardData {
  changes: ChangeRecordDTO[];
  analysisRuns: AnalysisRunDTO[];
  impactNodes: ImpactNodeDTO[];
  actionRecommendations: ActionRecommendationDTO[];
  auditEvents: AuditEventDTO[];
}

export interface TrendPoint {
  /** ISO date (UTC) of the Monday that starts the week bucket. */
  weekStart: string;
  label: string;
  created: number;
}

export interface ActivityItem {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  changeId: string | null;
  changeTitle: string | null;
  details: string;
}

export interface DashboardMetrics {
  totals: {
    changes: number;
    analyzed: number;
    highPriority: number;
    pendingReviews: number;
    impactedProjects: number;
    actionsPendingApproval: number;
  };
  trends: TrendPoint[];
  statusBreakdown: { status: ChangeStatus; count: number }[];
  recentActivity: ActivityItem[];
  generatedAt: string;
}

/** Uniform resolver / API result envelope. */
export type ResolverResult<T> =
  | ({ ok: true } & T)
  | { ok: false; code: string; message: string; details?: unknown };
