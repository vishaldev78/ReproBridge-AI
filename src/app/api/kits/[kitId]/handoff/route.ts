import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { handoffKit } from "@/lib/reprobridge/services/kit-service";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ kitId: string }> }) {
  try {
    const { kitId } = await params;
    const result = await handoffKit(kitId);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
