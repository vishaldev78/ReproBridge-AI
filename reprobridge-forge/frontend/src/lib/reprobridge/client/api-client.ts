"use client";

// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Forge bridge API client.
//
// The preview harness called REST-style paths with fetch(); the
// Forge Custom UI bundle has no HTTP server, so every call is
// translated to @forge/bridge `invoke(routeKey, payload)` against
// the app resolver (route map below — the EXACT contract exposed
// by the Forge backend, Task 5).
//
// Payload sent to the resolver:  { params, query, body }
//   params — {curly} segments captured from the matched pattern
//   query  — URL query params (string values; empty values omitted)
//   body   — init.json (undefined when absent; no `method` is sent,
//            it is derivable from the route map)
//
// The resolver ALWAYS answers with one of:
//   { ok: true,  data: <T> }
//   { ok: false, error: { code, message, details? } }
//
// All errors carry the server's ErrorCode so views can pick the
// right UI state (retry / permission / integration / state conflict).
// ═══════════════════════════════════════════════════════════════

import { invoke } from "@forge/bridge";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApiError";
  }
  get retryable(): boolean {
    return this.code === "INTEGRATION" || this.code === "RATE_LIMIT" || this.code === "INTERNAL";
  }
}

type ApiInit = Omit<RequestInit, "body"> & { json?: unknown };

// REST-style routePath pattern -> method -> resolver routeKey.
// Stored as an ordered list because the same pattern legitimately
// appears with several methods (e.g. /assistant GET/POST/DELETE).
// `{curly}` segments become params; most-specific patterns win.
const ROUTE_MAP: { pattern: string; method: string; route: string }[] = [
  { pattern: "/", method: "GET", route: "health" },
  { pattern: "/ai/diagnose", method: "POST", route: "ai.diagnose" },
  { pattern: "/overview", method: "GET", route: "overview.get" },
  { pattern: "/cases", method: "GET", route: "cases.list" },
  { pattern: "/cases", method: "POST", route: "cases.create" },
  { pattern: "/cases/{caseId}", method: "GET", route: "cases.get" },
  { pattern: "/cases/{caseId}", method: "DELETE", route: "cases.delete" },
  { pattern: "/cases/{caseId}/analyze", method: "POST", route: "cases.analyze" },
  { pattern: "/cases/{caseId}/duplicates", method: "GET", route: "duplicates.list" },
  { pattern: "/cases/{caseId}/duplicates", method: "POST", route: "duplicates.scan" },
  { pattern: "/cases/{caseId}/kits", method: "POST", route: "kits.create" },
  { pattern: "/demo", method: "POST", route: "demo.action" },
  { pattern: "/duplicates/{candidateId}/confirm", method: "POST", route: "duplicates.confirm" },
  { pattern: "/engineering", method: "GET", route: "engineering.list" },
  { pattern: "/engineering/{linkId}", method: "PATCH", route: "engineering.update" },
  { pattern: "/engineering/{linkId}/pull-requests", method: "POST", route: "engineering.addPR" },
  { pattern: "/kits/{kitId}", method: "PUT", route: "kits.save" },
  { pattern: "/kits/{kitId}/approve", method: "POST", route: "kits.approve" },
  { pattern: "/kits/{kitId}/reject", method: "POST", route: "kits.reject" },
  { pattern: "/kits/{kitId}/submit", method: "POST", route: "kits.submit" },
  { pattern: "/kits/{kitId}/handoff", method: "POST", route: "kits.handoff" },
  { pattern: "/pull-requests/{prId}", method: "PATCH", route: "prs.update" },
  { pattern: "/resolution", method: "GET", route: "resolution.list" },
  { pattern: "/resolution/{caseId}/action", method: "POST", route: "resolution.action" },
  { pattern: "/analytics", method: "GET", route: "analytics.get" },
  { pattern: "/assistant", method: "GET", route: "assistant.get" },
  { pattern: "/assistant", method: "POST", route: "assistant.ask" },
  { pattern: "/assistant", method: "DELETE", route: "assistant.clear" },
  { pattern: "/audit", method: "GET", route: "audit.get" },
  { pattern: "/settings", method: "GET", route: "settings.get" },
  { pattern: "/settings", method: "PUT", route: "settings.put" },
  { pattern: "/teamwork/related", method: "GET", route: "teamwork.related" },
  { pattern: "/teamwork/discover", method: "POST", route: "teamwork.discover" },
];

// Pre-split segments; match-ordered most-specific first (more static
// segments rank higher; longer pattern as tie-break).
const ROUTE_ENTRIES = ROUTE_MAP.map((entry) => ({
  ...entry,
  segments: entry.pattern.split("/").filter(Boolean),
})).sort((a, b) => {
  const staticCount = (e: (typeof ROUTE_ENTRIES)[number]) =>
    e.segments.filter((s) => !(s.startsWith("{") && s.endsWith("}"))).length;
  const byStatic = staticCount(b) - staticCount(a);
  return byStatic !== 0 ? byStatic : b.pattern.length - a.pattern.length;
});

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

interface ParsedPath {
  routePath: string;
  query: Record<string, string>;
}

function parsePath(path: string): ParsedPath {
  let routePath = path;
  const qIndex = routePath.indexOf("?");
  let querySource = "";
  if (qIndex >= 0) {
    querySource = routePath.slice(qIndex + 1);
    routePath = routePath.slice(0, qIndex);
  }

  // Views call REST-style paths ("/api/cases?…") — strip the /api
  // prefix so "/api/cases/123" matches the "/cases/{caseId}" family.
  if (routePath === "/api") routePath = "/";
  else if (routePath.startsWith("/api/")) routePath = routePath.slice(4);

  const query: Record<string, string> = {};
  if (querySource.length > 0) {
    const search = new URLSearchParams(querySource);
    search.forEach((value, key) => {
      if (value !== "") query[key] = value; // omit empty values
    });
  }

  return { routePath, query };
}

interface ResolvedRoute {
  routeKey: string;
  params: Record<string, string>;
}

function resolveRoute(routePath: string, method: string): ResolvedRoute {
  const pathSegments = routePath.split("/").filter(Boolean);

  for (const entry of ROUTE_ENTRIES) {
    if (entry.method !== method) continue;
    if (entry.segments.length !== pathSegments.length) continue;

    const params: Record<string, string> = {};
    let matched = true;
    for (let i = 0; i < entry.segments.length; i++) {
      const segment = entry.segments[i];
      if (segment.startsWith("{") && segment.endsWith("}")) {
        params[segment.slice(1, -1)] = safeDecode(pathSegments[i]);
      } else if (segment !== pathSegments[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { routeKey: entry.route, params };
  }

  throw new ApiError("VALIDATION", `No resolver route is registered for ${method} ${routePath}.`, {
    method,
    routePath,
  });
}

export async function api<T>(path: string, init?: ApiInit): Promise<T> {
  const { json, ...rest } = init ?? {};

  // Method is derivable from the route map (GET routes never carry
  // json; POST/PUT/PATCH do). An explicit init.method wins — views
  // pass it for DELETE and friends.
  const method = (rest.method ?? (json !== undefined ? "POST" : "GET")).toUpperCase();

  const { routePath, query } = parsePath(path);
  const { routeKey, params } = resolveRoute(routePath, method);

  let envelope: unknown;
  try {
    envelope = await invoke(routeKey, { params, query, body: json });
  } catch {
    // Bridge/network failure — invoke() rejected.
    throw new ApiError(
      "INTEGRATION",
      "Could not reach the app backend. If this persists, reload the page.",
      { retryable: true }
    );
  }

  const result = envelope as
    | { ok: true; data: unknown }
    | { ok: false; error?: { code?: string; message?: string; details?: Record<string, unknown> } }
    | null
    | undefined;

  if (result !== null && typeof result === "object" && (result as { ok?: unknown }).ok === true) {
    return (result as { ok: true; data: unknown }).data as T;
  }

  if (result !== null && typeof result === "object" && (result as { ok?: unknown }).ok === false) {
    const error = (
      result as {
        ok: false;
        error?: { code?: string; message?: string; details?: Record<string, unknown> };
      }
    ).error;
    throw new ApiError(error?.code ?? "INTERNAL", error?.message ?? "Request failed", error?.details);
  }

  throw new ApiError("INTERNAL", "Unexpected response envelope from the app backend.");
}
