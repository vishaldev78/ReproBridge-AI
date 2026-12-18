import { NextResponse } from "next/server";
import { computeDashboardMetrics } from "@changeripple-core/services/dashboard";
import { ensureSeed, prismaStorage } from "@/lib/changeripple/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/changeripple/metrics
 * Command Center metrics computed from actually stored records.
 * Contract mirrors the Forge resolver getDashboardMetrics.
 */
export async function GET() {
  try {
    await ensureSeed();
    const data = await prismaStorage.loadDashboardData();
    const metrics = computeDashboardMetrics(data, new Date());
    return NextResponse.json({ ok: true, metrics });
  } catch (error) {
    console.error("[changeripple] metrics computation failed:", error);
    return NextResponse.json(
      {
        ok: false,
        code: "INTERNAL",
        message: "Failed to compute dashboard metrics.",
      },
      { status: 500 },
    );
  }
}
