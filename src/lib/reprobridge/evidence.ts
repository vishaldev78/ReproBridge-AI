// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Evidence gate (deterministic validation)
//
// CORE HONESTY RULE:
//   A reproduction step is valid ⟺
//     (evidenceIds.length ≥ 1)  XOR  (hypothesis === true)
//
//   A step must EITHER cite at least one evidence reference that
//   exists for the kit's case, OR be explicitly declared a
//   hypothesis. Never both, never neither.
//
// This validator runs: (a) after AI kit generation, (b) after every
// user save, and (c) as an approve-blocker. Approve is impossible
// while validationErrors is non-empty.
// ═══════════════════════════════════════════════════════════════

import type { KitSections, ValidationError } from "./types";

export function validateKitSections(sections: KitSections, validEvidenceIds: Set<string>): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!sections.summary || sections.summary.trim().length < 10) {
    errors.push({ section: "summary", message: "Summary must be at least 10 characters." });
  }

  if (!sections.steps || sections.steps.length === 0) {
    errors.push({ section: "steps", message: "At least one reproduction step is required." });
  }

  for (const step of sections.steps ?? []) {
    if (!step.action.trim()) {
      errors.push({ section: "steps", stepId: step.id, message: `Step "${step.id}" is missing its action.` });
      continue;
    }
    const hasEvidence = (step.evidenceIds ?? []).length > 0;
    const isHypothesis = step.hypothesis === true;

    if (hasEvidence && isHypothesis) {
      errors.push({
        section: "steps",
        stepId: step.id,
        message: `Step "${step.id}" is both evidence-backed and marked as hypothesis — pick one.`,
      });
      continue;
    }
    if (!hasEvidence && !isHypothesis) {
      errors.push({
        section: "steps",
        stepId: step.id,
        message: `Step "${step.id}" has no evidence and is not marked as hypothesis. Attach evidence or mark it as an assumption.`,
      });
      continue;
    }
    if (hasEvidence) {
      for (const evId of step.evidenceIds) {
        if (!validEvidenceIds.has(evId)) {
          errors.push({
            section: "steps",
            stepId: step.id,
            message: `Step "${step.id}" references evidence "${evId}" which does not exist for this case.`,
          });
        }
      }
    }
  }

  if (!sections.expected.trim()) {
    errors.push({ section: "expected", message: "Expected result is required." });
  }
  if (!sections.actual.trim()) {
    errors.push({ section: "actual", message: "Actual result is required." });
  }

  return errors;
}

export function isKitValid(errors: ValidationError[]): boolean {
  return errors.length === 0;
}
