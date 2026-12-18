// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — State machines (deterministic transitions)
//
// Invariant enforced across the app:
//   RESOLVED / CONFIRMED transitions can NEVER be triggered by a
//   PR event. Only explicit human resolution actions move a case
//   into RESOLVED (via ResolutionRecord.confirm), and reopened
//   cases mark their engineering link STALE.
// ═══════════════════════════════════════════════════════════════

import type { CaseStatus, KitStatus } from "./types";

export const CASE_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  NEW: ["ANALYZING", "CLOSED"],
  ANALYZING: ["ANALYZED", "CLOSED"],
  ANALYZED: ["KIT_DRAFTED", "ANALYZING", "CLOSED"],
  KIT_DRAFTED: ["HANDED_OFF", "ANALYZING", "CLOSED"],
  HANDED_OFF: ["AWAITING_VERIFICATION", "CLOSED"],
  AWAITING_VERIFICATION: ["RESOLVED", "REOPENED", "CLOSED"],
  RESOLVED: ["REOPENED", "CLOSED"],
  REOPENED: ["ANALYZING", "KIT_DRAFTED", "CLOSED"],
  CLOSED: [],
};

export const KIT_TRANSITIONS: Record<KitStatus, KitStatus[]> = {
  DRAFT: ["IN_REVIEW"],
  IN_REVIEW: ["APPROVED", "REJECTED", "DRAFT"],
  APPROVED: [], // approved kits are immutable; edits require a new version via reopen flow
  REJECTED: ["DRAFT"],
};

export function canTransitionCase(from: CaseStatus, to: CaseStatus): boolean {
  return (CASE_TRANSITIONS[from] ?? []).includes(to);
}

export function canTransitionKit(from: KitStatus, to: KitStatus): boolean {
  return (KIT_TRANSITIONS[from] ?? []).includes(to);
}

export class StateError extends Error {
  code = "STATE" as const;
  constructor(message: string) {
    super(message);
    this.name = "StateError";
  }
}

export function assertCaseTransition(from: CaseStatus, to: CaseStatus): void {
  if (!canTransitionCase(from, to)) {
    throw new StateError(`Illegal case transition ${from} → ${to}.`);
  }
}
