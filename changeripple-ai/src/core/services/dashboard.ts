import type {
  ActivityItem,
  AnalysisRunDTO,
  DashboardData,
  DashboardMetrics,
  ImpactNodeDTO,
  TrendPoint,
} from "../types";
import { CHANGE_STATUSES } from "../types";

// ─────────────────────────────────────────────────────────────────
// Command Center metrics — deterministic, pure, testable.
// Every number is computed from actually stored records. There are no
// hardcoded or decorative statistics. Priority is derived from the
// LATEST completed analysis run per change (evidence-based), not from
// guesses: a change without a completed analysis is never counted as
// high priority.
// ─────────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000;
const TREND_WEEKS = 8;
const MAX_RECENT_ACTIVITY = 10;

/**
 * Derive the containing project key from an impact node identifier.
 * - jira.issue: "veh-1421" → "VEH"
 * - confluence.page: externalId is "SPACE:pageId" → "CHENG"
 * Returns null when the identifier cannot be attributed to a project.
 */
export function extractProjectKey(
  entityType: ImpactNodeDTO["entityType"],
  externalId: string,
): string | null {
  if (entityType === "jira.issue") {
    const match = /^([A-Z][A-Z0-9]*)-\d+$/i.exec(externalId.trim());
    return match ? match[1].toUpperCase() : null;
  }
  const space = externalId.split(":")[0]?.trim();
  return space ? space.toUpperCase() : null;
}

export function computeDashboardMetrics(
  data: DashboardData,
  now: Date = new Date(),
): DashboardMetrics {
  // 1. Latest completed analysis run per change.
  const latestRunByChange = new Map<string, AnalysisRunDTO>();
  for (const run of data.analysisRuns) {
    if (run.status !== "COMPLETE") continue;
    const previous = latestRunByChange.get(run.changeId);
    if (
      !previous ||
      new Date(run.generatedAt).getTime() > new Date(previous.generatedAt).getTime()
    ) {
      latestRunByChange.set(run.changeId, run);
    }
  }
  const highPriority = [...latestRunByChange.values()].filter(
    (run) => run.riskLevel === "HIGH",
  ).length;

  // 2. Distinct impacted projects, derived from real impact nodes only.
  const projectKeys = new Set<string>();
  for (const node of data.impactNodes) {
    const key = extractProjectKey(node.entityType, node.externalId);
    if (key) projectKeys.add(key);
  }

  // 3. Weekly creation trend: 8 Monday-based UTC buckets, oldest first,
  //    zero-filled. Each change lands in the bucket of the week that
  //    contains its creation day; changes older than the window are
  //    intentionally excluded from the trend.
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const dayOfWeek = (new Date(todayUtc).getUTCDay() + 6) % 7; // Monday = 0
  const currentMonday = todayUtc - dayOfWeek * DAY_MS;
  const oldestMonday = currentMonday - (TREND_WEEKS - 1) * 7 * DAY_MS;
  const weekCounts = new Map<string, number>();
  for (let i = TREND_WEEKS - 1; i >= 0; i--) {
    const weekStart = new Date(currentMonday - i * 7 * DAY_MS)
      .toISOString()
      .slice(0, 10);
    weekCounts.set(weekStart, 0);
  }
  for (const change of data.changes) {
    const changeDay = Date.UTC(
      new Date(change.createdAt).getUTCFullYear(),
      new Date(change.createdAt).getUTCMonth(),
      new Date(change.createdAt).getUTCDate(),
    );
    const offsetDays = Math.floor((changeDay - oldestMonday) / (7 * DAY_MS));
    if (offsetDays < 0 || offsetDays >= TREND_WEEKS) continue;
    const bucketKey = new Date(oldestMonday + offsetDays * 7 * DAY_MS)
      .toISOString()
      .slice(0, 10);
    weekCounts.set(bucketKey, (weekCounts.get(bucketKey) ?? 0) + 1);
  }
  const weekLabelFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const trends: TrendPoint[] = [...weekCounts.entries()].map(
    ([weekStart, created]) => ({
      weekStart,
      label: weekLabelFormatter.format(new Date(`${weekStart}T00:00:00Z`)),
      created,
    }),
  );

  // 4. Status breakdown in canonical status order.
  const statusBreakdown = CHANGE_STATUSES.map((status) => ({
    status,
    count: data.changes.filter((change) => change.status === status).length,
  }));

  // 5. Recent activity: latest audit events joined with change titles.
  const titleById = new Map(data.changes.map((change) => [change.id, change.title]));
  const recentActivity: ActivityItem[] = [...data.auditEvents]
    .sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, MAX_RECENT_ACTIVITY)
    .map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      actor: event.actor,
      action: event.action,
      changeId: event.changeId,
      changeTitle: event.changeId
        ? (titleById.get(event.changeId) ?? null)
        : null,
      details: event.details,
    }));

  return {
    totals: {
      changes: data.changes.length,
      analyzed: latestRunByChange.size,
      highPriority,
      pendingReviews: data.changes.filter(
        (change) => change.status === "IN_REVIEW",
      ).length,
      impactedProjects: projectKeys.size,
      actionsPendingApproval: data.actionRecommendations.filter(
        (rec) => rec.status === "PROPOSED",
      ).length,
    },
    trends,
    statusBreakdown,
    recentActivity,
    generatedAt: now.toISOString(),
  };
}
