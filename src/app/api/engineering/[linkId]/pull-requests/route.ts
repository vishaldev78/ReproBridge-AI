import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { AddPrSchema } from "@/lib/reprobridge/types";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/reprobridge/audit";
import { toLinkDTO } from "@/lib/reprobridge/services/mappers";

// Adds a PR link as a user-recorded fact. Bitbucket integration is
// disconnected in this environment, so state stays what the user
// records — the UI says so honestly.
export async function POST(req: NextRequest, { params }: { params: Promise<{ linkId: string }> }) {
  try {
    const { linkId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = AddPrSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));

    const link = await db.engineeringLink.findUnique({ where: { id: linkId } });
    if (!link) throw new ApiRouteError("NOT_FOUND", "Engineering link not found.");

    await db.pullRequestLink.upsert({
      where: { engineeringLinkId_repo_prNumber: { engineeringLinkId: linkId, repo: parsed.data.repo, prNumber: parsed.data.prNumber } },
      update: {
        title: parsed.data.title,
        prUrl: parsed.data.prUrl,
        checkedAt: new Date(),
      },
      create: {
        engineeringLinkId: linkId,
        repo: parsed.data.repo,
        prNumber: parsed.data.prNumber,
        title: parsed.data.title,
        prUrl: parsed.data.prUrl,
        state: "OPEN",
      },
    });
    await db.engineeringLink.update({ where: { id: linkId }, data: { linkStatus: "PR_LINKED" } });

    await recordAudit({
      actor: "user",
      action: "PR_LINK_RECORDED",
      entityType: "engineering_link",
      entityId: linkId,
      details: { bugRef: link.bugRef, repo: parsed.data.repo, prNumber: parsed.data.prNumber, source: "manual (Bitbucket integration disconnected)" },
    });

    const full = await db.engineeringLink.findUnique({
      where: { id: linkId },
      include: { case: true, kit: true, pullRequests: true },
    });
    return NextResponse.json(toLinkDTO(full!), { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
