import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { UpdatePrSchema } from "@/lib/reprobridge/types";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/reprobridge/audit";
import { toLinkDTO } from "@/lib/reprobridge/services/mappers";

// Updates PR state (e.g. MERGED). INVARIANT: this NEVER touches the
// case's resolution status — merged PRs do not resolve customer
// issues. Only the PR fact is recorded.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ prId: string }> }) {
  try {
    const { prId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdatePrSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

    const pr = await db.pullRequestLink.findUnique({ where: { id: prId }, include: { engineering: true } });
    if (!pr) throw new ApiRouteError("NOT_FOUND", "Pull request link not found.");

    await db.pullRequestLink.update({
      where: { id: prId },
      data: { state: parsed.data.state, note: parsed.data.note, checkedAt: new Date() },
    });

    await recordAudit({
      actor: "user",
      action: "PR_STATE_RECORDED",
      entityType: "pull_request_link",
      entityId: prId,
      outcome: "OK",
      details: {
        repo: pr.repo,
        prNumber: pr.prNumber,
        state: parsed.data.state,
        bugRef: pr.engineering.bugRef,
        note: "PR fact only — resolution status intentionally untouched (merged PRs never auto-resolve).",
      },
    });

    const full = await db.engineeringLink.findUnique({
      where: { id: pr.engineeringLinkId },
      include: { case: true, kit: true, pullRequests: true },
    });
    return NextResponse.json(toLinkDTO(full!));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
