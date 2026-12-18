import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { RejectKitSchema } from "@/lib/reprobridge/types";
import { rejectKit } from "@/lib/reprobridge/services/kit-service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ kitId: string }> }) {
  try {
    const { kitId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = RejectKitSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
    return NextResponse.json(await rejectKit(kitId, parsed.data.reason));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
