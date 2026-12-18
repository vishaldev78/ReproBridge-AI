// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Row → DTO mappers (transport shapes)
// ═══════════════════════════════════════════════════════════════

import type {
  AuditEvent,
  CaseAnalysis,
  DuplicateCandidate,
  EngineeringLink,
  PullRequestLink,
  ReproductionKit,
  ResolutionRecord,
  SupportCase,
  KitRevision,
} from "../storage/schema";
import { safeParseJson } from "../common/audit";
import type {
  AnalysisDTO,
  AuditDTO,
  DuplicateCandidateDTO,
  EngineeringLinkDTO,
  EvidenceRefDTO,
  ExtractedFact,
  Hypothesis,
  KitDTO,
  PrDTO,
  ResolutionDTO,
  RevisionDTO,
} from "../common/types";

// ── Audit ──

export function toAuditDTO(r: AuditEvent): AuditDTO {
  return {
    id: r.id,
    actor: r.actor,
    action: r.action,
    entityType: r.entityType,
    entityId: r.entityId,
    outcome: r.outcome,
    correlationId: r.correlationId,
    details: safeParseJson<Record<string, unknown>>(r.detailsJson, {}),
    createdAt: r.createdAt.toISOString(),
  };
}

// ── Analysis ──

export function toAnalysisDTO(r: CaseAnalysis): AnalysisDTO {
  return {
    id: r.id,
    caseId: r.caseId,
    status: (r.status as "COMPLETE" | "PARTIAL" | "FAILED") ?? "PARTIAL",
    problemSummary: r.problemSummary,
    expectedBehavior: r.expectedBehavior,
    actualBehavior: r.actualBehavior,
    facts: safeParseJson<ExtractedFact[]>(r.factsJson, []),
    hypotheses: safeParseJson<Hypothesis[]>(r.hypothesesJson, []),
    missingFields: safeParseJson<string[]>(r.missingFieldsJson, []),
    errorSignatures: safeParseJson<string[]>(r.errorSignaturesJson, []),
    environment: safeParseJson<Record<string, string>>(r.environmentJson, {}),
    llmMeta: safeParseJson<{ latencyMs: number; retried: boolean }>(r.llmMetaJson, { latencyMs: 0, retried: false }),
    createdAt: r.createdAt.toISOString(),
  };
}

// ── Kit ──

type KitRow = ReproductionKit & { case?: SupportCase; revisions?: KitRevision[] };

export function toKitDTO(r: KitRow): KitDTO {
  const revisions: RevisionDTO[] = (r.revisions ?? []).map((rev) => ({
    id: rev.id,
    version: rev.version,
    author: rev.author,
    note: rev.note,
    createdAt: rev.createdAt.toISOString(),
  }));
  return {
    id: r.id,
    caseId: r.caseId,
    caseKey: r.case?.key ?? "",
    caseTitle: r.case?.title ?? "",
    version: r.version,
    baseVersion: r.version,
    status: r.status as KitDTO["status"],
    sections: safeParseJson<KitDTO["sections"]>(r.sectionsJson, {
      summary: "",
      environment: { browser: "", os: "", version: "", other: "" },
      preconditions: [],
      steps: [],
      expected: "",
      actual: "",
      errorSignatures: [],
      unknowns: [],
    }),
    validationErrors: safeParseJson<KitDTO["validationErrors"]>(r.validationErrorsJson, []),
    approvedBy: r.approvedBy,
    approvedAt: r.approvedAt?.toISOString() ?? null,
    rejectionReason: r.rejectionReason,
    revisions,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

// ── Engineering link ──

type LinkRow = EngineeringLink & {
  case?: SupportCase;
  kit?: ReproductionKit;
  pullRequests?: PullRequestLink[];
};

export function toLinkDTO(r: LinkRow): EngineeringLinkDTO {
  const prs: PrDTO[] = (r.pullRequests ?? []).map((pr) => ({
    id: pr.id,
    repo: pr.repo,
    prNumber: pr.prNumber,
    prUrl: pr.prUrl,
    title: pr.title,
    state: pr.state as PrDTO["state"],
    note: pr.note,
    checkedAt: pr.checkedAt.toISOString(),
  }));
  return {
    id: r.id,
    caseId: r.caseId,
    caseKey: r.case?.key ?? "",
    caseTitle: r.case?.title ?? "",
    kitId: r.kitId,
    kitStatus: (r.kit?.status ?? "APPROVED") as EngineeringLinkDTO["kitStatus"],
    bugRef: r.bugRef,
    bugTitle: r.bugTitle,
    bugStatus: r.bugStatus,
    fixVersion: r.fixVersion,
    jiraIssueKey: r.jiraIssueKey,
    jiraLinkedAt: r.jiraLinkedAt?.toISOString() ?? null,
    linkStatus: r.linkStatus as EngineeringLinkDTO["linkStatus"],
    pullRequests: prs,
    createdAt: r.createdAt.toISOString(),
  };
}

// ── Resolution ──

type ResolutionRow = ResolutionRecord & { case?: SupportCase };

export function toResolutionDTO(r: ResolutionRow): ResolutionDTO {
  return {
    caseId: r.caseId,
    caseKey: r.case?.key ?? "",
    caseTitle: r.case?.title ?? "",
    caseStatus: (r.case?.status ?? "NEW") as ResolutionDTO["caseStatus"],
    kitId: null,
    bugRef: null,
    status: r.status as ResolutionDTO["status"],
    requestedAt: r.requestedAt?.toISOString() ?? null,
    confirmedAt: r.confirmedAt?.toISOString() ?? null,
    confirmedBy: r.confirmedBy,
    confirmationNote: r.confirmationNote,
    reopenedAt: r.reopenedAt?.toISOString() ?? null,
    reopenReason: r.reopenReason,
  };
}

// ── Duplicate candidate ──

type DupRow = DuplicateCandidate & { similarCase?: SupportCase | null };

export function toDuplicateDTO(r: DupRow): DuplicateCandidateDTO {
  return {
    id: r.id,
    caseId: r.caseId,
    similarCaseId: r.similarCaseId,
    similarCaseKey: r.similarCase?.key ?? "",
    similarCaseTitle: r.similarCase?.title ?? "",
    similarCaseStatus: (r.similarCase?.status ?? "NEW") as DuplicateCandidateDTO["similarCaseStatus"],
    score: r.score,
    signals: safeParseJson<DuplicateCandidateDTO["signals"]>(r.signalsJson, {
      tokenJaccard: 0,
      errorSignature: 0,
      envOverlap: 0,
      versionDistance: 0,
      componentMatch: 0,
    }),
    confirmed: r.confirmed,
    createdAt: r.createdAt.toISOString(),
  };
}

// ── Case list DTO ──

type CaseListRow = SupportCase & {
  analyses?: CaseAnalysis[];
  kits?: ReproductionKit[];
  engineeringLink?: EngineeringLink | null;
  resolution?: ResolutionRecord | null;
  _count?: { duplicateSources: number };
};

export function toCaseDTO(r: CaseListRow): import("../common/types").CaseDTO {
  const latest = r.analyses && r.analyses.length > 0 ? toAnalysisDTO(r.analyses[0]) : null;
  return {
    id: r.id,
    key: r.key,
    title: r.title,
    customer: r.customer,
    severity: r.severity as import("../common/types").Severity,
    status: r.status as import("../common/types").CaseStatus,
    product: r.product,
    productVersion: r.productVersion,
    redactionCount: r.redactionCount,
    dataSource: r.dataSource as import("../common/types").DataSource,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    analysis: latest,
    kits: (r.kits ?? []).map((k) => ({
      id: k.id,
      status: k.status as KitDTO["status"],
      version: k.version,
      validationErrorCount: safeParseJson<unknown[]>(k.validationErrorsJson, []).length,
    })),
    engineeringLink: r.engineeringLink
      ? {
          id: r.engineeringLink.id,
          bugRef: r.engineeringLink.bugRef,
          linkStatus: r.engineeringLink.linkStatus as import("../common/types").LinkStatus,
          jiraIssueKey: r.engineeringLink.jiraIssueKey,
        }
      : null,
    resolution: r.resolution ? { status: r.resolution.status as import("../common/types").ResolutionStatus } : null,
    duplicateCount: r._count?.duplicateSources ?? 0,
  };
}

// ── Evidence ──

export function toEvidenceDTO(
  r: { id: string; sourceType: string; quote: string; charStart: number; charEnd: number }
): EvidenceRefDTO {
  return {
    id: r.id,
    sourceType: r.sourceType,
    quote: r.quote,
    charStart: r.charStart,
    charEnd: r.charEnd,
  };
}
