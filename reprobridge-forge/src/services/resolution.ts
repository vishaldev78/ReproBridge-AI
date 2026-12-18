// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Resolution tracking service
//
// INVARIANT: a customer-reported case becomes RESOLVED only when a
// human explicitly confirms it (or it is closed as duplicate /
// manually closed). A merged PR NEVER triggers RESOLVED — merged
// PRs only update the engineering link's PR facts.
// ═══════════════════════════════════════════════════════════════

import { db } from "../storage/db";
import { ApiRouteError } from "../common/api-error";
import { recordAudit } from "../common/audit";
import { assertCaseTransition, StateError } from "../common/states";
import { toResolutionDTO } from "./mappers";
import type { ResolutionDTO } from "../common/types";

export async function resolutionAction(
  caseId: string,
  action: "request" | "confirm" | "reopen",
  payload: { confirmedBy?: string; note?: string }
): Promise<ResolutionDTO> {
  const kase = await db.supportCase.findUnique({
    where: { id: caseId },
    include: { engineeringLink: true, resolution: true },
  });
  if (!kase) throw new ApiRouteError("NOT_FOUND", "Support case not found.");

  const record =
    kase.resolution ??
    (await db.resolutionRecord.create({ data: { caseId } }));

  try {
    if (action === "request") {
      // Requesting verification is allowed once handed off
      if (!["HANDED_OFF", "AWAITING_VERIFICATION"].includes(kase.status)) {
        throw new StateError(
          "Verification can be requested only after the kit has been handed off to engineering."
        );
      }
      if (record.status === "REQUESTED" || record.status === "CONFIRMED") {
        throw new StateError(`Resolution is already ${record.status.toLowerCase()}.`);
      }
      await assertCaseTransition(kase.status as never, "AWAITING_VERIFICATION");
      await db.$transaction(async (tx) => {
        await tx.resolutionRecord.update({
          where: { caseId },
          data: { status: "REQUESTED", requestedAt: new Date() },
        });
        await tx.supportCase.update({ where: { id: caseId }, data: { status: "AWAITING_VERIFICATION" } });
      });
      await recordAudit({
        actor: "user",
        action: "VERIFICATION_REQUESTED",
        entityType: "case",
        entityId: caseId,
        details: { caseKey: kase.key, bugRef: kase.engineeringLink?.bugRef ?? null },
      });
    } else if (action === "confirm") {
      if (kase.status !== "AWAITING_VERIFICATION" && record.status !== "REQUESTED") {
        throw new StateError("Only a case awaiting verification can be confirmed as resolved.");
      }
      if (!payload.confirmedBy || payload.confirmedBy.trim().length === 0) {
        throw new ApiRouteError("VALIDATION", "Confirming resolution requires the confirmations's owner (confirmedBy).");
      }
      await assertCaseTransition(kase.status as never, "RESOLVED");
      await db.$transaction(async (tx) => {
        await tx.resolutionRecord.update({
          where: { caseId },
          data: {
            status: "CONFIRMED",
            confirmedAt: new Date(),
            confirmedBy: payload.confirmedBy!.slice(0, 120),
            confirmationNote: (payload.note ?? "").slice(0, 500),
          },
        });
        await tx.supportCase.update({ where: { id: caseId }, data: { status: "RESOLVED" } });
        if (kase.engineeringLink) {
          await tx.engineeringLink.update({
            where: { id: kase.engineeringLink.id },
            data: { linkStatus: "VERIFIED" },
          });
        }
      });
      await recordAudit({
        actor: "user",
        action: "CUSTOMER_CONFIRMATION_RECORDED",
        entityType: "case",
        entityId: caseId,
        outcome: "OK",
        details: { caseKey: kase.key, confirmedBy: payload.confirmedBy!.slice(0, 120) },
      });
    } else {
      // reopen
      if (!["AWAITING_VERIFICATION", "RESOLVED"].includes(kase.status)) {
        throw new StateError("Only awaiting-verification or resolved cases can be reopened.");
      }
      await assertCaseTransition(kase.status as never, "REOPENED");
      await db.$transaction(async (tx) => {
        await tx.resolutionRecord.update({
          where: { caseId },
          data: { status: "REOPENED", reopenedAt: new Date(), reopenReason: (payload.note ?? "").slice(0, 500) },
        });
        await tx.supportCase.update({ where: { id: caseId }, data: { status: "REOPENED" } });
        if (kase.engineeringLink) {
          // The fix did not hold — the engineering link goes stale, the kit may need revision
          await tx.engineeringLink.update({
            where: { id: kase.engineeringLink.id },
            data: { linkStatus: "STALE" },
          });
        }
      });
      await recordAudit({
        actor: "user",
        action: "CASE_REOPENED",
        entityType: "case",
        entityId: caseId,
        outcome: "PARTIAL",
        details: { caseKey: kase.key, reason: (payload.note ?? "").slice(0, 300) },
      });
    }
  } catch (err) {
    if (err instanceof StateError) throw new ApiRouteError("STATE", err.message);
    throw err;
  }

  const updated = await db.resolutionRecord.findUnique({ where: { caseId }, include: { case: true } });
  return toResolutionDTO(updated!);
}

export async function listResolutions(): Promise<ResolutionDTO[]> {
  // Every case that has entered the handoff stage participates in
  // resolution tracking, even before a ResolutionRecord row exists
  // (its status is derived as NOT_REQUESTED).
  const cases = await db.supportCase.findMany({
    where: { status: { in: ["HANDED_OFF", "AWAITING_VERIFICATION", "RESOLVED", "REOPENED"] } },
    include: { resolution: true, engineeringLink: true },
    orderBy: { updatedAt: "desc" },
  });
  return cases.map((c) => {
    const r = c.resolution;
    return {
      caseId: c.id,
      caseKey: c.key,
      caseTitle: c.title,
      caseStatus: c.status as ResolutionDTO["caseStatus"],
      kitId: c.engineeringLink?.kitId ?? null,
      bugRef: c.engineeringLink?.bugRef ?? null,
      status: (r?.status ?? "NOT_REQUESTED") as ResolutionDTO["status"],
      requestedAt: r?.requestedAt?.toISOString() ?? null,
      confirmedAt: r?.confirmedAt?.toISOString() ?? null,
      confirmedBy: r?.confirmedBy ?? null,
      confirmationNote: r?.confirmationNote ?? "",
      reopenedAt: r?.reopenedAt?.toISOString() ?? null,
      reopenReason: r?.reopenReason ?? "",
    };
  });
}
