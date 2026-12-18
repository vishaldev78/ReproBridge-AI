import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { ResolutionActionSchema } from "@/lib/reprobridge/types";
import { resolutionAction } from "@/lib/reprobridge/services/resolution";

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = ResolutionActionSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
    const result = await resolutionAction(caseId, parsed.data.action, {
      confirmedBy: parsed.data.confirmedBy,
      note: parsed.data.note,
    });
    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
