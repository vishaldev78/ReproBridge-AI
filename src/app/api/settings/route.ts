import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { SettingsPutSchema } from "@/lib/reprobridge/types";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/reprobridge/audit";
import type { SettingsDTO } from "@/lib/reprobridge/types";

async function readSettings(): Promise<SettingsDTO> {
  const rows = await db.integrationConfig.findMany({ orderBy: { product: "asc" } });
  // data retention days live in a synthetic row's config (audit product not used for retention)
  const retentionRow = await db.integrationConfig.findUnique({ where: { product: "ai" } });
  const cfg = (() => {
    try {
      return JSON.parse(retentionRow?.configJson ?? "{}") as Record<string, string>;
    } catch {
      return {};
    }
  })();
  const dataRetentionDays = parseInt(cfg.dataRetentionDays ?? "90", 10) || 90;

  return {
    integrations: rows.map((r) => ({
      product: r.product,
      connected: r.connected,
      config: (() => {
        try {
          return JSON.parse(r.configJson) as Record<string, string>;
        } catch {
          return {};
        }
      })(),
      updatedAt: r.updatedAt.toISOString(),
    })),
    dataRetentionDays,
  };
}

export async function GET() {
  try {
    // ensure defaults exist
    for (const product of ["ai", "jira", "jsm", "bitbucket", "confluence", "teamwork"]) {
      await db.integrationConfig.upsert({
        where: { product },
        update: {},
        create: {
          product,
          connected: product === "ai",
          configJson: product === "ai" ? JSON.stringify({ provider: "sandbox-llm" }) : "{}",
        },
      });
    }
    return NextResponse.json(await readSettings());
  } catch (err) {
    return apiErrorResponse(err);
  }
}

// Saves configuration values ONLY. `connected` is never settable from
// the client: without real credentials/credentials-backed verification
// an integration stays disconnected (honest state, no fake toggles).
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SettingsPutSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

    const row = await db.integrationConfig.findUnique({ where: { product: parsed.data.product } });
    if (!row) throw new ApiRouteError("NOT_FOUND", "Unknown integration product.");

    const currentCfg = (() => {
      try {
        return JSON.parse(row.configJson) as Record<string, string>;
      } catch {
        return {};
      }
    })();
    const nextCfg = { ...currentCfg, ...parsed.data.config };
    await db.integrationConfig.update({
      where: { product: parsed.data.product },
      data: { configJson: JSON.stringify(nextCfg), connected: false },
    });

    if (parsed.data.dataRetentionDays) {
      const aiRow = await db.integrationConfig.findUnique({ where: { product: "ai" } });
      const aiCfg = (() => {
        try {
          return JSON.parse(aiRow?.configJson ?? "{}") as Record<string, string>;
        } catch {
          return {};
        }
      })();
      aiCfg.dataRetentionDays = String(parsed.data.dataRetentionDays);
      await db.integrationConfig.update({ where: { product: "ai" }, data: { configJson: JSON.stringify(aiCfg) } });
    }

    await recordAudit({
      actor: "user",
      action: "CONFIG_UPDATED",
      entityType: "integration",
      entityId: parsed.data.product,
      outcome: "PARTIAL",
      details: {
        product: parsed.data.product,
        savedKeys: Object.keys(parsed.data.config),
        connected: "unchanged (false) — real credentials required to connect",
        retentionDays: parsed.data.dataRetentionDays ?? undefined,
      },
    });

    return NextResponse.json(await readSettings());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
