import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { getOverview } from "@/lib/reprobridge/services/aggregations";

export async function GET() {
  try {
    return NextResponse.json(await getOverview());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
