// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — API error taxonomy (maps to the 9 UI states)
//
// Forge edition: no HTTP layer — the resolver wraps every route in
// toErrorEnvelope() and the Custom UI bridge client turns it back
// into ApiError. Same codes, same messages as the harness.
// ═══════════════════════════════════════════════════════════════

import type { ErrorCode } from "./types";

export class ApiRouteError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApiRouteError";
  }
}

export interface ErrorEnvelope {
  code: ErrorCode | "INTERNAL";
  message: string;
  details?: Record<string, unknown>;
}

export function toErrorEnvelope(err: unknown): ErrorEnvelope {
  if (err instanceof ApiRouteError) {
    return {
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    };
  }
  // Log for operators — Forge runtime logs are visible via `forge logs`.
  console.error("[resolver] unhandled error:", err);
  return { code: "INTERNAL", message: "Unexpected server error. The action can be retried." };
}

export function zodMessage(err: unknown): string {
  if (err && typeof err === "object" && "issues" in err && Array.isArray((err as { issues: unknown }).issues)) {
    const issues = (err as { issues: { message: string; path: (string | number)[] }[] }).issues;
    return issues
      .slice(0, 4)
      .map((i) => `${i.path.join(".") || "input"}: ${i.message}`)
      .join("; ");
  }
  return "Invalid request payload.";
}
