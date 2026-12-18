import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/reprobridge/audit";
import type { RelatedWorkResultDTO } from "@/lib/reprobridge/types";

/**
 * Local preview harness mirror of the Forge `teamwork.related` route.
 *
 * The real integration lives in reprobridge-forge/src/integrations/
 * teamwork.ts: queries are built ONLY from a schema discovered via
 * spec-standard GraphQL introspection and executed with
 * asUser().requestTeamworkGraph() — which only exists inside the
 * Forge runtime. Here we report that honestly; nothing is fabricated.
 */
export async function GET(req: NextRequest) {
  try {
    const caseKey = req.nextUrl.searchParams.get("caseKey")?.trim() ?? "";
    const product = req.nextUrl.searchParams.get("product")?.trim() ?? "";
    if (!caseKey) {
      return NextResponse.json(
        { code: "VALIDATION", message: "caseKey query parameter is required." },
        { status: 400 }
      );
    }

    const cfg = await db.integrationConfig.findUnique({ where: { product: "teamwork" } });
    const result: RelatedWorkResultDTO = {
      ok: false,
      items: [],
      note: cfg?.connected
        ? "Teamwork Graph queries run inside the Forge runtime (asUser requestTeamworkGraph). Deploy the Forge app to get live related-work context."
        : "Teamwork Graph integration is not connected — enable it in Settings after the probe succeeds. Nothing is fabricated (V11).",
    };

    await recordAudit({
      actor: "system",
      action: "TWG_RELATED_WORK_QUERY",
      entityType: "support_case",
      entityId: caseKey,
      outcome: "PARTIAL",
      details: { product: product || "n/a", runtime: "preview-harness", result: "honest-unavailable" },
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/teamwork/related] failed:", err);
    return NextResponse.json(
      { code: "INTERNAL", message: "Related-work lookup failed." },
      { status: 500 }
    );
  }
}
