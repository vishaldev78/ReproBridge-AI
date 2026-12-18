import { db } from "@/lib/db";
import { buildSyntheticDataset } from "@changeripple-core/seed/synthetic";
import type { StorageAdapter } from "@changeripple-core/storage/types";
import type {
  ActionRecommendationDTO,
  AnalysisRunDTO,
  AuditEventDTO,
  ChangeRecordDTO,
  DashboardData,
  GetChangesInput,
  ImpactNodeDTO,
} from "@changeripple-core/types";

// ─────────────────────────────────────────────────────────────────
// Local preview harness storage (Prisma/SQLite).
// The production target runs the same domain core against Forge
// installation-scoped storage (changeripple-ai/src/resolver/
// forge-storage.ts). Both adapters implement the same contract, so
// the Command Center behaves identically in dev and on Forge.
//
// The synthetic dataset is seeded once, on first request, only when
// the change table is empty. Every seeded record carries
// dataSource = "SYNTHETIC_SEED" and is labeled in the UI.
// ─────────────────────────────────────────────────────────────────

let seedChecked = false;

export async function ensureSeed(): Promise<void> {
  if (seedChecked) return;
  const existing = await db.changeRecord.count();
  if (existing === 0) {
    const dataset = buildSyntheticDataset(new Date());
    await db.changeRecord.createMany({
      data: dataset.changes.map((change) => ({
        ...change,
        effectiveDate: new Date(change.effectiveDate),
        createdAt: new Date(change.createdAt),
        updatedAt: new Date(change.updatedAt),
      })),
    });
    await db.documentVersion.createMany({
      data: dataset.documentVersions.map((doc) => ({
        ...doc,
        createdAt: new Date(doc.createdAt),
      })),
    });
    await db.analysisRun.createMany({
      data: dataset.analysisRuns.map((run) => ({
        ...run,
        generatedAt: new Date(run.generatedAt),
      })),
    });
    await db.impactNode.createMany({
      data: dataset.impactNodes.map((node) => ({
        ...node,
        lastCheckedAt: new Date(node.lastCheckedAt),
      })),
    });
    await db.impactEdge.createMany({ data: dataset.impactEdges });
    await db.evidenceReference.createMany({
      data: dataset.evidence.map((ev) => ({
        ...ev,
        createdAt: new Date(ev.createdAt),
      })),
    });
    await db.actionRecommendation.createMany({
      data: dataset.actionRecommendations.map((rec) => ({
        ...rec,
        createdAt: new Date(rec.createdAt),
      })),
    });
    await db.auditEvent.createMany({
      data: dataset.auditEvents.map((event) => ({
        ...event,
        timestamp: new Date(event.timestamp),
      })),
    });
    await db.integrationConfig.createMany({
      data: dataset.integrationConfigs.map((cfg) => ({
        ...cfg,
        updatedAt: new Date(cfg.updatedAt),
      })),
    });
  }
  seedChecked = true;
}

const iso = (value: Date): string => value.toISOString();

function serializeChange(row: {
  id: string;
  title: string;
  description: string;
  supplierName: string;
  componentId: string;
  category: string;
  effectiveDate: Date;
  status: string;
  dataSource: string;
  createdAt: Date;
  updatedAt: Date;
}): ChangeRecordDTO {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    supplierName: row.supplierName,
    componentId: row.componentId,
    category: row.category as ChangeRecordDTO["category"],
    effectiveDate: iso(row.effectiveDate),
    status: row.status as ChangeRecordDTO["status"],
    dataSource: row.dataSource as ChangeRecordDTO["dataSource"],
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

export class PrismaStorageAdapter implements StorageAdapter {
  async loadDashboardData(): Promise<DashboardData> {
    const [changeRows, runRows, nodeRows, recRows, auditRows] =
      await Promise.all([
        db.changeRecord.findMany({ orderBy: { createdAt: "desc" } }),
        db.analysisRun.findMany({ orderBy: { generatedAt: "desc" } }),
        db.impactNode.findMany({ orderBy: { id: "asc" } }),
        db.actionRecommendation.findMany({ orderBy: { createdAt: "desc" } }),
        db.auditEvent.findMany({ orderBy: { timestamp: "desc" }, take: 60 }),
      ]);

    const changes: ChangeRecordDTO[] = changeRows.map(serializeChange);
    const analysisRuns: AnalysisRunDTO[] = runRows.map((row) => ({
      id: row.id,
      changeId: row.changeId,
      status: row.status as AnalysisRunDTO["status"],
      riskLevel: row.riskLevel as AnalysisRunDTO["riskLevel"],
      confidence: row.confidence,
      warnings: row.warnings,
      generatedAt: iso(row.generatedAt),
    }));
    const impactNodes: ImpactNodeDTO[] = nodeRows.map((row) => ({
      id: row.id,
      changeId: row.changeId,
      entityType: row.entityType as ImpactNodeDTO["entityType"],
      externalId: row.externalId,
      label: row.label,
      severity: row.severity as ImpactNodeDTO["severity"],
      confidence: row.confidence,
      lastCheckedAt: iso(row.lastCheckedAt),
    }));
    const actionRecommendations: ActionRecommendationDTO[] = recRows.map(
      (row) => ({
        id: row.id,
        analysisId: row.analysisId,
        actionType: row.actionType as ActionRecommendationDTO["actionType"],
        title: row.title,
        description: row.description,
        owner: row.owner,
        status: row.status as ActionRecommendationDTO["status"],
        jiraIssueKey: row.jiraIssueKey,
        createdAt: iso(row.createdAt),
      }),
    );
    const auditEvents: AuditEventDTO[] = auditRows.map((row) => ({
      id: row.id,
      changeId: row.changeId,
      actor: row.actor,
      action: row.action,
      details: row.details,
      timestamp: iso(row.timestamp),
    }));

    return {
      changes,
      analysisRuns,
      impactNodes,
      actionRecommendations,
      auditEvents,
    };
  }
}

export const prismaStorage: StorageAdapter = new PrismaStorageAdapter();

export async function listChanges(
  input: GetChangesInput,
): Promise<ChangeRecordDTO[]> {
  await ensureSeed();
  const rows = await db.changeRecord.findMany({
    where: input.status ? { status: input.status } : undefined,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(serializeChange);
}
