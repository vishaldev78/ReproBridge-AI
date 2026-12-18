import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { analyzeCase } from "@/lib/reprobridge/services/analysis";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  try {
    const { caseId } = await params;
    const result = await analyzeCase(caseId);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
