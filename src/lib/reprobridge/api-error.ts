// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — API error taxonomy (maps to the 9 UI states)
// ═══════════════════════════════════════════════════════════════

import { NextResponse } from "next/server";
import type { ErrorCode } from "./types";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION: 400,
  PERMISSION: 403,
  NOT_FOUND: 404,
  INTEGRATION: 502,
  RATE_LIMIT: 429,
  STATE: 409,
  INTERNAL: 500,
};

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

export function apiErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiRouteError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) } },
      { status: STATUS_BY_CODE[err.code] }
    );
  }
  console.error("[api] unhandled error:", err);
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Unexpected server error. The action can be retried." } },
    { status: 500 }
  );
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
