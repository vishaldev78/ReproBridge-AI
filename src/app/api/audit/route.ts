import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/reprobridge/api-error";
import { db } from "@/lib/db";
import { toAuditDTO } from "@/lib/reprobridge/services/mappers";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(100, Math.max(10, parseInt(sp.get("pageSize") ?? "40", 10) || 40));
    const action = sp.get("action") ?? undefined;

    const where = action && action !== "ALL" ? { action } : {};
    const [rows, total] = await Promise.all([
      db.auditEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      db.auditEvent.count({ where }),
    ]);
    return NextResponse.json({ items: rows.map(toAuditDTO), total, page, pageSize });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
