import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { getAnalytics } from "@/lib/reprobridge/services/aggregations";

export async function GET() {
  try {
    return NextResponse.json(await getAnalytics());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
