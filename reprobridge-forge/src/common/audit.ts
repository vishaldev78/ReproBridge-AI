// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Audit trail helper
//
// Every consequential action records an AuditEvent with a
// correlationId so a full pipeline run can be reconstructed.
// Sensitive payloads are NEVER stored in details — only counts,
// ids and outcome summaries.
// ═══════════════════════════════════════════════════════════════

import { db } from "../storage/db";

export type AuditActor = "user" | "ai" | "system";

export interface AuditInput {
  actor: AuditActor;
  action: string;
  entityType?: string;
  entityId?: string;
  outcome?: "OK" | "PARTIAL" | "ERROR";
  correlationId?: string;
  details?: Record<string, unknown>;
}

export function newCorrelationId(): string {
  return `corr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await db.auditEvent.create({
      data: {
        actor: input.actor,
        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        outcome: input.outcome ?? "OK",
        correlationId: input.correlationId ?? newCorrelationId(),
        detailsJson: JSON.stringify(input.details ?? {}),
      },
    });
  } catch {
    // Audit failures must never break the primary flow, but they are
    // surfaced in server logs for operators.
    console.error("[audit] failed to record event", input.action);
  }
}

export function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
