// ═══════════════════════════════════════════════════════════════
// REPROBRIDGE AI — Aggregations (Overview + Analytics)
// Every number here is computed from the database. There are NO
// hardcoded metrics anywhere in the product.
// ═══════════════════════════════════════════════════════════════

import { db } from "../storage/db";
import { safeParseJson } from "../common/audit";
import { toAuditDTO } from "./mappers";
import type { AnalyticsDTO, OverviewDTO } from "../common/types";

async function ensureIntegrationDefaults(): Promise<void> {
  // Forge: AI starts UNSET — no provider, no keys. The AI steps stay
  // honestly disabled (PARTIAL with a clear message) until an admin
  // configures a BYO provider in Settings. No fake "connected" states.
  const seeds = [
    { product: "ai", connected: false, configJson: JSON.stringify({ provider: "unset" }) },
    { product: "jira", connected: false, configJson: "{}" },
    { product: "jsm", connected: false, configJson: "{}" },
    { product: "bitbucket", connected: false, configJson: "{}" },
    { product: "confluence", connected: false, configJson: "{}" },
    { product: "teamwork", connected: false, configJson: "{}" },
  ];
  for (const s of seeds) {
    await db.integrationConfig.upsert({ where: { product: s.product }, update: {}, create: s });
  }
}

export async function getOverview(): Promise<OverviewDTO> {
  await ensureIntegrationDefaults();

  const [cases, analyses, kits, links, resolutions, dupConfirmed, integrations, auditRows] = await Promise.all([
    db.supportCase.findMany({
      select: { id: true, status: true, severity: true, createdAt: true, engineeringLink: { select: { createdAt: true } } },
    }),
    db.caseAnalysis.count(),
    db.reproductionKit.findMany({ select: { status: true } }),
    db.engineeringLink.findMany({ select: { id: true, jiraIssueKey: true, createdAt: true, case: { select: { createdAt: true } } } }),
    db.resolutionRecord.findMany({ select: { status: true } }),
    db.duplicateCandidate.count({ where: { confirmed: true } }),
    db.integrationConfig.findMany(),
    db.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
  ]);

  const statusCounts = new Map<string, number>();
  const severityCounts = new Map<string, number>();
  for (const c of cases) {
    statusCounts.set(c.status, (statusCounts.get(c.status) ?? 0) + 1);
    severityCounts.set(c.severity, (severityCounts.get(c.severity) ?? 0) + 1);
  }

  const kitApproved = kits.filter((k) => k.status === "APPROVED").length;
  const resolved = cases.filter((c) => c.status === "RESOLVED").length;
  const open = cases.filter((c) => !["RESOLVED", "CLOSED"].includes(c.status)).length;

  const handoffDurations = links
    .map((l) => l.createdAt.getTime() - (l.case?.createdAt.getTime() ?? l.createdAt.getTime()))
    .filter((ms) => ms > 0);
  const avgHoursToHandoff =
    handoffDurations.length > 0
      ? Math.round((handoffDurations.reduce((a, b) => a + b, 0) / handoffDurations.length / 3600000) * 10) / 10
      : null;

  const analyzedCount = analyses > 0 ? await db.supportCase.count({ where: { analyses: { some: {} } } }) : 0;
  const kitCount = await db.supportCase.count({ where: { kits: { some: {} } } });
  const handedOff = links.length;

  const integrationsMap: Record<string, boolean> = {};
  for (const i of integrations) integrationsMap[i.product] = i.connected;

  return {
    totals: {
      cases: cases.length,
      openCases: open,
      analyses,
      kits: kits.length,
      approvedKits: kitApproved,
      handoffs: handedOff,
      bugs: handedOff,
      jiraLinkedBugs: links.filter((l) => l.jiraIssueKey !== null).length,
      resolvedCases: resolved,
      duplicatesConfirmed: dupConfirmed,
    },
    byStatus: [...statusCounts.entries()].map(([status, count]) => ({ status, count })),
    bySeverity: [...severityCounts.entries()].map(([severity, count]) => ({ severity, count })),
    funnel: [
      { stage: "reported", label: "Cases received", count: cases.length },
      { stage: "analyzed", label: "Analyzed", count: analyzedCount },
      { stage: "kit", label: "Kit drafted", count: kitCount },
      { stage: "handed_off", label: "Handed to engineering", count: handedOff },
      { stage: "resolved", label: "Confirmed resolved", count: resolved },
    ],
    avgHoursToHandoff,
    recentAudit: auditRows.map(toAuditDTO),
    demoDataPresent: await db.supportCase.count({ where: { dataSource: "SYNTHETIC_SEED" } }) > 0,
    integrations: integrationsMap,
  };
}

export async function getAnalytics(): Promise<AnalyticsDTO> {
  const [overview, kits, analyses, resolutionRows] = await Promise.all([
    getOverview(),
    db.reproductionKit.findMany({ select: { status: true } }),
    db.caseAnalysis.findMany({ select: { errorSignaturesJson: true } }),
    db.resolutionRecord.findMany({ select: { status: true } }),
  ]);

  // Cases per day, last 14 days (from real createdAt values)
  const cases = await db.supportCase.findMany({ select: { createdAt: true } });
  const byDay = new Map<string, number>();
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    byDay.set(d.toISOString().slice(0, 10), 0);
  }
  for (const c of cases) {
    const key = c.createdAt.toISOString().slice(0, 10);
    if (byDay.has(key)) byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  const decisions = kits.filter((k) => k.status === "APPROVED" || k.status === "REJECTED");
  const kitApprovalRate =
    decisions.length > 0
      ? Math.round((kits.filter((k) => k.status === "APPROVED").length / decisions.length) * 100)
      : null;

  const sigCounts = new Map<string, number>();
  for (const a of analyses) {
    for (const s of safeParseJson<string[]>(a.errorSignaturesJson, [])) {
      const key = s.trim().toLowerCase();
      if (key.length >= 4) sigCounts.set(s.trim(), (sigCounts.get(s.trim()) ?? 0) + 1);
    }
  }
  const topErrorSignatures = [...sigCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([signature, count]) => ({ signature, count }));

  const resolutionCounts = new Map<string, number>();
  for (const r of resolutionRows) resolutionCounts.set(r.status, (resolutionCounts.get(r.status) ?? 0) + 1);

  return {
    casesByDay: [...byDay.entries()].map(([day, count]) => ({ day, count })),
    bySeverity: overview.bySeverity,
    byStatus: overview.byStatus,
    kitApprovalRate,
    topErrorSignatures,
    resolutionCounts: [...resolutionCounts.entries()].map(([status, count]) => ({ status, count })),
    avgHoursToHandoff: overview.avgHoursToHandoff,
    totals: overview.totals,
  };
}
