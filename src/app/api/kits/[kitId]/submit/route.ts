import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { submitKit } from "@/lib/reprobridge/services/kit-service";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ kitId: string }> }) {
  try {
    const { kitId } = await params;
    return NextResponse.json(await submitKit(kitId));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
