import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { db } from "@/lib/db";
import { toLinkDTO } from "@/lib/reprobridge/services/mappers";

export async function GET() {
  try {
    const rows = await db.engineeringLink.findMany({
      include: { case: true, kit: true, pullRequests: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items: rows.map(toLinkDTO) });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
