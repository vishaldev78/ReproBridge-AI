import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/reprobridge/audit";
import type { TwgDiscoverResponse } from "@/lib/reprobridge/types";

/**
 * Local preview harness mirror of the Forge `teamwork.discover` route.
 *
 * Real schema discovery runs spec-standard GraphQL introspection
 * (__schema/__type) against the live Teamwork Graph endpoint via
 * asUser().requestTeamworkGraph() — Forge runtime only. The preview
 * harness reports that honestly instead of inventing a fake schema.
 */
export async function POST() {
  try {
    const cfg = await db.integrationConfig.findUnique({ where: { product: "teamwork" } });

    const body: TwgDiscoverResponse = {
      discovered: false,
      error: cfg?.connected
        ? "Schema discovery runs inside the Forge runtime (asUser requestTeamworkGraph introspection). Deploy the Forge app and click Discover there."
        : "Teamwork Graph integration is not connected — connection is probe-verified inside the Forge runtime first. Nothing is fabricated (V11).",
    };

    await recordAudit({
      actor: "system",
      action: "TWG_SCHEMA_DISCOVERY_FAILED",
      entityType: "integration",
      entityId: "teamwork",
      outcome: "PARTIAL",
      details: { runtime: "preview-harness", reason: "introspection requires the Forge runtime" },
    });

    return NextResponse.json(body);
  } catch (err) {
    console.error("[api/teamwork/discover] failed:", err);
    return NextResponse.json(
      { code: "INTERNAL", message: "Schema discovery failed." },
      { status: 500 }
    );
  }
}
