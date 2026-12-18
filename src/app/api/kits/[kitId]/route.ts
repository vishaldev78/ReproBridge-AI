import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { SaveKitSchema } from "@/lib/reprobridge/types";
import { saveKit } from "@/lib/reprobridge/services/kit-service";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ kitId: string }> }) {
  try {
    const { kitId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = SaveKitSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
    const kit = await saveKit(kitId, parsed.data);
    return NextResponse.json(kit);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
