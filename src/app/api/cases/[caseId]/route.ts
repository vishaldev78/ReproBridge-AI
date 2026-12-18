import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { deleteCase, getCaseDetail } from "@/lib/reprobridge/services/case-service";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    return NextResponse.json(await getCaseDetail(caseId));
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    await deleteCase(caseId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
