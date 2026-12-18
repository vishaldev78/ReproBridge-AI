// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Case service (list / detail / create / delete)
// ═══════════════════════════════════════════════════════════════

import { db } from "../storage/db";
import { ApiRouteError } from "../common/api-error";
import { recordAudit } from "../common/audit";
import { redactText } from "../common/redact";
import { toCaseDTO } from "./mappers";
import { nextCaseKey } from "./seed";
import type { CaseDTO, CaseDetailDTO, CreateCaseInput } from "../common/types";

export interface CaseListParams {
  query?: string;
  status?: string;
  severity?: string;
  dataSource?: string;
  page: number;
  pageSize: number;
}

const CASE_LIST_INCLUDE = {
  analyses: { orderBy: { createdAt: "desc" as const }, take: 1 },
  kits: true,
  engineeringLink: true,
  resolution: true,
  _count: { select: { duplicateSources: true } },
};

export async function listCases(params: CaseListParams): Promise<{ items: CaseDTO[]; total: number; page: number; pageSize: number }> {
  const where: Record<string, unknown> = {};
  if (params.status && params.status !== "ALL") where.status = params.status;
  if (params.severity && params.severity !== "ALL") where.severity = params.severity;
  if (params.dataSource && params.dataSource !== "ALL") where.dataSource = params.dataSource;
  if (params.query) {
    const q = params.query.trim();
    where.OR = [{ title: { contains: q } }, { key: { contains: q } }, { customer: { contains: q } }];
  }

  const [rows, total] = await Promise.all([
    db.supportCase.findMany({
      where,
      include: CASE_LIST_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    db.supportCase.count({ where }),
  ]);

  return { items: rows.map(toCaseDTO), total, page: params.page, pageSize: params.pageSize };
}

export async function getCaseDetail(caseId: string): Promise<CaseDetailDTO> {
  const row = await db.supportCase.findUnique({
    where: { id: caseId },
    include: {
      analyses: { orderBy: { createdAt: "desc" } },
      kits: { orderBy: { createdAt: "asc" }, include: { revisions: { orderBy: { version: "asc" } } } },
      engineeringLink: { include: { case: true, kit: true, pullRequests: true } },
      resolution: { include: { case: true } },
      evidence: true,
      duplicateSources: { include: { similarCase: true } },
      _count: { select: { duplicateSources: true } },
    },
  });
  if (!row) throw new ApiRouteError("NOT_FOUND", "Support case not found.");

  const base = toCaseDTO({ ...row, analyses: row.analyses.slice(0, 1) });
  const latestAnalysis = row.analyses[0] ?? null;

  return {
    ...base,
    rawText: row.rawText,
    redactedText: row.redactedText,
    analysis: latestAnalysis
      ? {
          ...base.analysis!,
          evidence: row.evidence.map((e) => ({
            id: e.id,
            sourceType: e.sourceType,
            quote: e.quote,
            charStart: e.charStart,
            charEnd: e.charEnd,
          })),
        }
      : null,
    kits: row.kits.map((k) => ({
      id: k.id,
      caseId: k.caseId,
      caseKey: row.key,
      caseTitle: row.title,
      version: k.version,
      baseVersion: k.version,
      status: k.status as CaseDetailDTO["kits"][number]["status"],
      sections: safeJson(k.sectionsJson, {
        summary: "",
        environment: { browser: "", os: "", version: "", other: "" },
        preconditions: [],
        steps: [],
        expected: "",
        actual: "",
        errorSignatures: [],
        unknowns: [],
      }),
      validationErrors: safeJson(k.validationErrorsJson, []),
      approvedBy: k.approvedBy,
      approvedAt: k.approvedAt?.toISOString() ?? null,
      rejectionReason: k.rejectionReason,
      revisions: k.revisions.map((r) => ({
        id: r.id,
        version: r.version,
        author: r.author,
        note: r.note,
        createdAt: r.createdAt.toISOString(),
      })),
      createdAt: k.createdAt.toISOString(),
      updatedAt: k.updatedAt.toISOString(),
    })),
    duplicates: row.duplicateSources.map((d) => ({
      id: d.id,
      caseId: d.caseId,
      similarCaseId: d.similarCaseId,
      similarCaseKey: d.similarCase?.key ?? "",
      similarCaseTitle: d.similarCase?.title ?? "",
      similarCaseStatus: (d.similarCase?.status ?? "NEW") as CaseDetailDTO["duplicates"][number]["similarCaseStatus"],
      score: d.score,
      signals: safeJson(d.signalsJson, { tokenJaccard: 0, errorSignature: 0, envOverlap: 0, versionDistance: 0, componentMatch: 0 }),
      confirmed: d.confirmed,
      createdAt: d.createdAt.toISOString(),
    })),
    engineeringLink: row.engineeringLink
      ? {
          id: row.engineeringLink.id,
          caseId: row.engineeringLink.caseId,
          caseKey: row.engineeringLink.case?.key ?? row.key,
          caseTitle: row.engineeringLink.case?.title ?? row.title,
          kitId: row.engineeringLink.kitId,
          kitStatus: (row.engineeringLink.kit?.status ?? "APPROVED") as CaseDetailDTO["kits"][number]["status"],
          bugRef: row.engineeringLink.bugRef,
          bugTitle: row.engineeringLink.bugTitle,
          bugStatus: row.engineeringLink.bugStatus,
          fixVersion: row.engineeringLink.fixVersion,
          jiraIssueKey: row.engineeringLink.jiraIssueKey,
          jiraLinkedAt: row.engineeringLink.jiraLinkedAt?.toISOString() ?? null,
          linkStatus: row.engineeringLink.linkStatus as import("../common/types").LinkStatus,
          pullRequests: (row.engineeringLink.pullRequests ?? []).map((pr) => ({
            id: pr.id,
            repo: pr.repo,
            prNumber: pr.prNumber,
            prUrl: pr.prUrl,
            title: pr.title,
            state: pr.state as "OPEN" | "MERGED" | "DECLINED",
            note: pr.note,
            checkedAt: pr.checkedAt.toISOString(),
          })),
          createdAt: row.engineeringLink.createdAt.toISOString(),
        }
      : null,
    resolution: row.resolution ? { status: row.resolution.status as import("../common/types").ResolutionStatus } : null,
  };
}

function safeJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function createCase(input: CreateCaseInput): Promise<CaseDTO> {
  // Store the raw text as entered, but also compute the redaction preview
  // so the UI can show what the AI will (and will not) see.
  const redaction = redactText(input.rawText.replace(/\r\n?/g, "\n").trim());

  const key = await nextCaseKey();
  const row = await db.supportCase.create({
    data: {
      key,
      title: input.title.trim(),
      customer: input.customer.trim(),
      severity: input.severity,
      product: input.product.trim(),
      productVersion: input.productVersion.trim(),
      rawText: input.rawText,
      normalizedText: input.rawText.replace(/\r\n?/g, "\n").trim(),
      redactedText: redaction.text,
      redactionCount: redaction.total,
      dataSource: "USER",
    },
    include: CASE_LIST_INCLUDE,
  });

  await recordAudit({
    actor: "user",
    action: "CASE_CREATED",
    entityType: "case",
    entityId: row.id,
    details: { caseKey: key, redactions: redaction.total, dataSource: "USER" },
  });

  return toCaseDTO(row);
}

export async function deleteCase(caseId: string): Promise<void> {
  const row = await db.supportCase.findUnique({ where: { id: caseId } });
  if (!row) throw new ApiRouteError("NOT_FOUND", "Support case not found.");
  await db.duplicateCandidate.deleteMany({ where: { OR: [{ caseId }, { similarCaseId: caseId }] } });
  await db.supportCase.delete({ where: { id: caseId } });
  await recordAudit({
    actor: "user",
    action: "CASE_DELETED",
    entityType: "case",
    entityId: caseId,
    details: { caseKey: row.key },
  });
}
