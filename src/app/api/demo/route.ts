import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse } from "@/lib/reprobridge/api-error";
import { purgeDemoData, seedDemoWorkspace } from "@/lib/reprobridge/services/seed";
import { z } from "zod";

const DemoActionSchema = z.object({ action: z.enum(["seed", "purge"]) });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = DemoActionSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", "action must be 'seed' or 'purge'.");

    if (parsed.data.action === "seed") {
      return NextResponse.json(await seedDemoWorkspace());
    }
    return NextResponse.json(await purgeDemoData());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
