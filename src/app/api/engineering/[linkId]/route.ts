import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { UpdateLinkSchema } from "@/lib/reprobridge/types";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/reprobridge/audit";
import { toLinkDTO } from "@/lib/reprobridge/services/mappers";

// Manual engineering facts (bugStatus / fixVersion) — recorded as
// user-entered facts. Never auto-derived from PR state.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ linkId: string }> }) {
  try {
    const { linkId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateLinkSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

    const existing = await db.engineeringLink.findUnique({ where: { id: linkId } });
    if (!existing) throw new ApiRouteError("NOT_FOUND", "Engineering link not found.");

    const data: { bugStatus?: string; fixVersion?: string | null; linkStatus?: string } = {};
    if (parsed.data.bugStatus) data.bugStatus = parsed.data.bugStatus;
    if (parsed.data.fixVersion !== undefined) {
      data.fixVersion = parsed.data.fixVersion || null;
      if (parsed.data.fixVersion && existing.linkStatus === "PR_LINKED") data.linkStatus = "FIX_VERSION_SET";
    }

    const updated = await db.engineeringLink.update({ where: { id: linkId }, data });
    await recordAudit({
      actor: "user",
      action: "ENGINEERING_STATUS_UPDATED",
      entityType: "engineering_link",
      entityId: linkId,
      details: { bugRef: existing.bugRef, ...data },
    });

    const full = await db.engineeringLink.findUnique({
      where: { id: linkId },
      include: { case: true, kit: true, pullRequests: true },
    });
    return NextResponse.json(toLinkDTO(full!));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
