"use client";

// Typed API client for ReproBridge AI.
// All errors carry the server's ErrorCode so views can pick the
// right UI state (retry / permission / integration / state conflict).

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

export async function api<T>(path: string, init?: ApiInit): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(path, {
      ...rest,
      method: rest.method ?? (json !== undefined ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", ...(rest.headers ?? {}) },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new ApiError("INTEGRATION", "Network error — could not reach the server.", { retryable: true });
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    // non-JSON response
  }

  if (!res.ok) {
    const body = payload as
      | { error?: { code?: string; message?: string }; details?: Record<string, unknown> }
      | null;
    throw new ApiError(
      body?.error?.code ?? "INTERNAL",
      body?.error?.message ?? `Request failed with status ${res.status}`,
      body?.details
    );
  }
  return payload as T;
}
