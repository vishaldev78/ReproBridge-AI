import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { confirmDuplicate } from "@/lib/reprobridge/services/duplicates";
import { z } from "zod";

const ConfirmSchema = z.object({ confirmed: z.boolean().default(true) });

export async function POST(req: NextRequest, { params }: { params: Promise<{ candidateId: string }> }) {
  try {
    const { candidateId } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = ConfirmSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
    const updated = await confirmDuplicate(candidateId, parsed.data.confirmed);
    return NextResponse.json(updated);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
