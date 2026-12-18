import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { listDuplicates, scanDuplicates } from "@/lib/reprobridge/services/duplicates";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    return NextResponse.json({ candidates: await listDuplicates(caseId) });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    return NextResponse.json({ candidates: await scanDuplicates(caseId) });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
