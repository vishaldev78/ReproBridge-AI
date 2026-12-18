import Resolver from "@forge/resolver";
import { computeDashboardMetrics } from "../core/services/dashboard";
import { SYNTHETIC_SEED_VERSION } from "../core/seed/synthetic";
import { getChangesInputSchema } from "../core/types";
import { ensureSeed, loadDashboardData } from "./forge-storage";

// ─────────────────────────────────────────────────────────────────
// ChangeRipple AI — Forge resolver functions (Phase 1).
// Contract follows docs/API_CONTRACTS.md: success → { ok: true, ... },
// failure → { ok: false, code, message, details? }.
// All inputs are validated with zod; errors never leak internals.
// ─────────────────────────────────────────────────────────────────

const APP_VERSION = "0.1.0";

const resolver = new Resolver();

resolver.define("health", async () => {
  return {
    ok: true,
    phase: 1,
    version: APP_VERSION,
    storage: "forge-kvs",
    seed: SYNTHETIC_SEED_VERSION,
  } as const;
});

resolver.define("getDashboardMetrics", async () => {
  try {
    await ensureSeed();
    const data = await loadDashboardData();
    const metrics = computeDashboardMetrics(data, new Date());
    return { ok: true, metrics };
  } catch {
    return {
      ok: false,
      code: "INTERNAL",
      message: "Failed to compute dashboard metrics. Check the app logs.",
    } as const;
  }
});

resolver.define("getChanges", async (ctx) => {
  const parsed = getChangesInputSchema.safeParse(ctx.payload ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "getChanges input validation failed.",
      details: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    } as const;
  }
  try {
    await ensureSeed();
    const { changes } = await loadDashboardData();
    const filtered = parsed.data.status
      ? changes.filter((change) => change.status === parsed.data.status)
      : changes;
    return { ok: true, changes: filtered };
  } catch {
    return {
      ok: false,
      code: "INTERNAL",
      message: "Failed to load changes. Check the app logs.",
    } as const;
  }
});

export const handler = resolver.getDefinition();
