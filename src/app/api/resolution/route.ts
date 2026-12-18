import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { listResolutions } from "@/lib/reprobridge/services/resolution";

export async function GET() {
  try {
    return NextResponse.json({ items: await listResolutions() });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
