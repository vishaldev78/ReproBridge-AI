import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { generateKitDraft } from "@/lib/reprobridge/services/kit-service";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    const kit = await generateKitDraft(caseId);
    return NextResponse.json(kit, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
