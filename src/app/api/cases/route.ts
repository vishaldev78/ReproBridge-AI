import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { CreateCaseSchema } from "@/lib/reprobridge/types";
import { createCase, listCases } from "@/lib/reprobridge/services/case-service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(5, parseInt(sp.get("pageSize") ?? "20", 10) || 20));
    const result = await listCases({
      query: sp.get("query") ?? undefined,
      status: sp.get("status") ?? undefined,
      severity: sp.get("severity") ?? undefined,
      dataSource: sp.get("dataSource") ?? undefined,
      page,
      pageSize,
    });
    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = CreateCaseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiRouteError("VALIDATION", zodMessage(parsed.error), { retryable: false });
    }
    const created = await createCase(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
