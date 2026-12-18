import { describe, expect, it } from "vitest";
import {
  buildSyntheticDataset,
  SYNTHETIC_SEED_VERSION,
  toDashboardData,
} from "../src/core/seed/synthetic";
import { computeDashboardMetrics, extractProjectKey } from "../src/core/services/dashboard";
import { MemoryStorageAdapter } from "../src/core/storage/memory";

// Deterministic reference time so bucket math is stable in CI.
const NOW = new Date("2026-12-10T09:00:00.000Z");
const dataset = buildSyntheticDataset(NOW);
const data = toDashboardData(dataset);

describe("synthetic seed dataset", () => {
  it("is labeled synthetic and deterministic in content", () => {
    expect(dataset.changes.length).toBe(14);
    for (const change of dataset.changes) {
      expect(change.dataSource).toBe("SYNTHETIC_SEED");
      expect(change.description).toContain("Synthetic demonstration record");
    }
    expect(dataset.auditEvents.every((e) => e.actor.length > 0)).toBe(true);
    expect(SYNTHETIC_SEED_VERSION).toBe("v1");
  });

  it("contains analyses for the expected changes", () => {
    expect(dataset.analysisRuns.length).toBe(8);
    expect(dataset.analysisRuns.every((run) => run.status === "COMPLETE")).toBe(true);
    expect(dataset.impactNodes.length).toBe(17);
    expect(dataset.evidence.length).toBe(17);
  });

  it("keeps every recommendation in PROPOSED state (approval gate)", () => {
    expect(dataset.actionRecommendations.length).toBe(9);
    expect(
      dataset.actionRecommendations.every((rec) => rec.status === "PROPOSED"),
    ).toBe(true);
    expect(
      dataset.actionRecommendations.every((rec) => rec.jiraIssueKey === null),
    ).toBe(true);
  });

  it("links every evidence record to a real change", () => {
    const changeIds = new Set(dataset.changes.map((c) => c.id));
    for (const ev of dataset.evidence) {
      expect(changeIds.has(ev.changeId)).toBe(true);
      expect(ev.excerpt.length).toBeGreaterThan(10);
      expect(ev.relevanceReason.length).toBeGreaterThan(10);
    }
  });

  it("keeps integrations explicitly disabled in the sandbox", () => {
    expect(
      dataset.integrationConfigs.every((cfg) => cfg.enabled === false),
    ).toBe(true);
  });
});

describe("computeDashboardMetrics", () => {
  const metrics = computeDashboardMetrics(data, NOW);

  it("computes totals from stored records only", () => {
    expect(metrics.totals.changes).toBe(14);
    expect(metrics.totals.analyzed).toBe(8);
    expect(metrics.totals.highPriority).toBe(3);
    expect(metrics.totals.pendingReviews).toBe(4);
    expect(metrics.totals.impactedProjects).toBe(4);
    expect(metrics.totals.actionsPendingApproval).toBe(9);
  });

  it("produces 8 Monday-based zero-filled weekly buckets", () => {
    expect(metrics.trends.length).toBe(8);
    const createdSum = metrics.trends.reduce((sum, point) => sum + point.created, 0);
    // 13 of the 14 seeded changes fall inside the 8-week window; the
    // oldest one (chg-001, 54 days ago) is intentionally excluded.
    expect(createdSum).toBe(13);
    for (const point of metrics.trends) {
      expect(new Date(`${point.weekStart}T00:00:00Z`).getUTCDay()).toBe(1); // Monday
    }
    // oldest bucket first
    expect(metrics.trends[0].weekStart < metrics.trends[7].weekStart).toBe(true);
  });

  it("sums the status breakdown to the total change count", () => {
    const sum = metrics.statusBreakdown.reduce((acc, s) => acc + s.count, 0);
    expect(sum).toBe(14);
    const analyzed = metrics.statusBreakdown.find((s) => s.status === "ANALYZED");
    const draft = metrics.statusBreakdown.find((s) => s.status === "DRAFT");
    expect(analyzed?.count).toBe(8);
    expect(draft?.count).toBe(2);
  });

  it("returns the latest audit activity, newest first", () => {
    expect(metrics.recentActivity.length).toBe(10);
    for (let i = 1; i < metrics.recentActivity.length; i++) {
      expect(
        new Date(metrics.recentActivity[i - 1].timestamp).getTime(),
      ).toBeGreaterThanOrEqual(
        new Date(metrics.recentActivity[i].timestamp).getTime(),
      );
    }
  });

  it("stamps generation time as ISO", () => {
    expect(metrics.generatedAt).toBe(NOW.toISOString());
  });

  it("never counts a change without a completed run as high priority", () => {
    const draftOnlyData = {
      changes: data.changes.filter((c) => c.status === "DRAFT"),
      analysisRuns: [],
      impactNodes: [],
      actionRecommendations: [],
      auditEvents: [],
    };
    const draftMetrics = computeDashboardMetrics(draftOnlyData, NOW);
    expect(draftMetrics.totals.highPriority).toBe(0);
    expect(draftMetrics.totals.changes).toBe(2);
  });
});

describe("extractProjectKey", () => {
  it("extracts uppercase project keys from Jira issue ids", () => {
    expect(extractProjectKey("jira.issue", "veh-1421")).toBe("VEH");
    expect(extractProjectKey("jira.issue", "SUPQ-887")).toBe("SUPQ");
    expect(extractProjectKey("jira.issue", "invalid")).toBeNull();
    expect(extractProjectKey("jira.issue", "-1421")).toBeNull();
  });

  it("extracts space keys from Confluence page ids", () => {
    expect(extractProjectKey("confluence.page", "CHENG:48211")).toBe("CHENG");
    expect(extractProjectKey("confluence.page", "")).toBeNull();
  });
});

describe("MemoryStorageAdapter", () => {
  it("serves the dashboard snapshot unchanged", async () => {
    const adapter = new MemoryStorageAdapter(data);
    const snapshot = await adapter.loadDashboardData();
    expect(snapshot.changes.length).toBe(14);
    expect(snapshot.auditEvents.length).toBe(data.auditEvents.length);
  });
});
