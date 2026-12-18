// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Duplicate Intelligence service
// Deterministic scoring only. A score is a RANKING SIGNAL, never
// proof. Human confirmation is a separate, explicit action.
// ═══════════════════════════════════════════════════════════════

import { db } from "../storage/db";
import { ApiRouteError } from "../common/api-error";
import { recordAudit, safeParseJson } from "../common/audit";
import { DUPLICATE_SCAN_MIN_SCORE, scoreSimilarity, type CaseFacts } from "../common/scoring";
import { toDuplicateDTO } from "./mappers";
import type { DuplicateCandidateDTO } from "../common/types";

function factsOf(
  kase: { title: string; product: string; productVersion: string },
  analysis: { problemSummary: string; errorSignaturesJson: string; environmentJson: string } | null
): CaseFacts {
  return {
    title: kase.title,
    problemSummary: analysis?.problemSummary ?? "",
    errorSignatures: analysis ? safeParseJson<string[]>(analysis.errorSignaturesJson, []) : [],
    environment: analysis ? safeParseJson<Record<string, string>>(analysis.environmentJson, {}) : {},
    productVersion: kase.productVersion,
    product: kase.product,
  };
}

export async function scanDuplicates(caseId: string): Promise<DuplicateCandidateDTO[]> {
  const kase = await db.supportCase.findUnique({
    where: { id: caseId },
    include: { analyses: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!kase) throw new ApiRouteError("NOT_FOUND", "Support case not found.");

  const selfFacts = factsOf(kase, kase.analyses[0] ?? null);

  const others = await db.supportCase.findMany({
    where: { id: { not: caseId }, status: { not: "CLOSED" } },
    include: { analyses: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  // Preserve prior human confirmations across rescans
  const prior = await db.duplicateCandidate.findMany({ where: { caseId } });
  const priorConfirmed = new Set(prior.filter((p) => p.confirmed).map((p) => p.similarCaseId));

  type Scored = { similarCaseId: string; score: number; signalsJson: string };
  const scored: Scored[] = [];
  for (const other of others) {
    const { score, signals } = scoreSimilarity(selfFacts, factsOf(other, other.analyses[0] ?? null));
    if (score >= DUPLICATE_SCAN_MIN_SCORE) {
      scored.push({ similarCaseId: other.id, score, signalsJson: JSON.stringify(signals) });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  await db.$transaction(async (tx) => {
    await tx.duplicateCandidate.deleteMany({ where: { caseId } });
    for (const s of scored) {
      await tx.duplicateCandidate.create({
        data: {
          caseId,
          similarCaseId: s.similarCaseId,
          score: s.score,
          signalsJson: s.signalsJson,
          confirmed: priorConfirmed.has(s.similarCaseId),
        },
      });
    }
  });

  await recordAudit({
    actor: "system",
    action: "DUPLICATE_SCAN_COMPLETED",
    entityType: "case",
    entityId: caseId,
    outcome: "OK",
    details: { caseKey: kase.key, scanned: others.length, candidates: scored.length, minScore: DUPLICATE_SCAN_MIN_SCORE },
  });

  const rows = await db.duplicateCandidate.findMany({
    where: { caseId },
    orderBy: { score: "desc" },
    include: { similarCase: true },
  });
  return rows.map(toDuplicateDTO);
}

export async function confirmDuplicate(candidateId: string, confirmed: boolean): Promise<DuplicateCandidateDTO> {
  const cand = await db.duplicateCandidate.findUnique({ where: { id: candidateId }, include: { similarCase: true, case: true } });
  if (!cand) throw new ApiRouteError("NOT_FOUND", "Duplicate candidate not found.");

  // Human confirmation can also merge statuses: confirming marks the
  // current case CLOSED as a duplicate of the similar one — explicitly
  // a human decision, never automatic.
  const updated = await db.$transaction(async (tx) => {
    const c = await tx.duplicateCandidate.update({ where: { id: candidateId }, data: { confirmed } });
    if (confirmed) {
      await tx.supportCase.update({
        where: { id: cand.caseId },
        data: { status: "CLOSED" },
      });
      await tx.resolutionRecord.upsert({
        where: { caseId: cand.caseId },
        update: { status: "NOT_REQUESTED" },
        create: { caseId: cand.caseId },
      });
    }
    return c;
  });

  await recordAudit({
    actor: "user",
    action: confirmed ? "DUPLICATE_CONFIRMED" : "DUPLICATE_UNCONFIRMED",
    entityType: "duplicate_candidate",
    entityId: candidateId,
    details: { caseKey: cand.case?.key, similarCaseKey: cand.similarCase?.key, score: cand.score },
  });

  return toDuplicateDTO({ ...updated, similarCase: cand.similarCase });
}

export async function listDuplicates(caseId: string): Promise<DuplicateCandidateDTO[]> {
  const rows = await db.duplicateCandidate.findMany({
    where: { caseId },
    orderBy: { score: "desc" },
    include: { similarCase: true },
  });
  return rows.map(toDuplicateDTO);
}
