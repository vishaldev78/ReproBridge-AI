import { storage } from "@forge/api";
import {
  buildSyntheticDataset,
  SYNTHETIC_SEED_VERSION,
} from "../core/seed/synthetic";
import type { DashboardData } from "../core/types";

// ─────────────────────────────────────────────────────────────────
// Forge storage adapter (Phase 1).
// Uses the app-level KVS via the storage API from @forge/api —
// installation-scoped by platform design, which is the tenant
// isolation boundary (one installation never sees another
// installation's keys).
//
// Phase 1 keeps coarse JSON keys (cr:*). Phase 2+ will migrate
// structured records to the Forge Custom Entity Store after that API
// is validated against current Atlassian documentation, and will add
// per-entity read/write methods to the StorageAdapter interface.
// ─────────────────────────────────────────────────────────────────

const KEY_SEED_VERSION = "cr:seedVersion";
const KEY_CHANGES = "cr:changes";
const KEY_ANALYSIS_RUNS = "cr:analysisRuns";
const KEY_IMPACT_NODES = "cr:impactNodes";
const KEY_RECOMMENDATIONS = "cr:recommendations";
const KEY_AUDIT_EVENTS = "cr:auditEvents";

function parseJsonArray<T>(raw: unknown): T[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Idempotent seed: on first use (or after a seed version bump) the
 * synthetic demonstration dataset is written into installation KVS.
 * Every seeded record is labeled dataSource = "SYNTHETIC_SEED" so the
 * UI can always tell demo data from user-created records.
 */
export async function ensureSeed(): Promise<void> {
  const currentSeed = await storage.get(KEY_SEED_VERSION);
  if (currentSeed === SYNTHETIC_SEED_VERSION) return;

  const dataset = buildSyntheticDataset(new Date());
  await storage.set(KEY_CHANGES, JSON.stringify(dataset.changes));
  await storage.set(KEY_ANALYSIS_RUNS, JSON.stringify(dataset.analysisRuns));
  await storage.set(KEY_IMPACT_NODES, JSON.stringify(dataset.impactNodes));
  await storage.set(
    KEY_RECOMMENDATIONS,
    JSON.stringify(dataset.actionRecommendations),
  );
  await storage.set(
    KEY_AUDIT_EVENTS,
    JSON.stringify(dataset.auditEvents.slice(-100)),
  );
  await storage.set(KEY_SEED_VERSION, SYNTHETIC_SEED_VERSION);
}

export async function loadDashboardData(): Promise<DashboardData> {
  const [changes, analysisRuns, impactNodes, recommendations, auditEvents] =
    await Promise.all([
      storage.get(KEY_CHANGES),
      storage.get(KEY_ANALYSIS_RUNS),
      storage.get(KEY_IMPACT_NODES),
      storage.get(KEY_RECOMMENDATIONS),
      storage.get(KEY_AUDIT_EVENTS),
    ]);

  return {
    changes: parseJsonArray(changes),
    analysisRuns: parseJsonArray(analysisRuns),
    impactNodes: parseJsonArray(impactNodes),
    actionRecommendations: parseJsonArray(recommendations),
    auditEvents: parseJsonArray(auditEvents),
  };
}
