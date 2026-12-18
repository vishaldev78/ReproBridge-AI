import { NextResponse } from "next/server";
import { getChangesInputSchema } from "@changeripple-core/types";
import { listChanges } from "@/lib/changeripple/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/changeripple/changes?status=<optional ChangeStatus>
 * Validated change list. Contract mirrors the Forge resolver
 * getChanges (docs/API_CONTRACTS.md).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status") ?? undefined;
  const parsed = getChangesInputSchema.safeParse({ status: statusParam });
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_INPUT",
        message: "Unknown status filter. Use one of: DRAFT, IN_REVIEW, ANALYZED, APPROVED, CLOSED.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const changes = await listChanges(parsed.data);
    return NextResponse.json({ ok: true, changes });
  } catch (error) {
    console.error("[changeripple] change list failed:", error);
    return NextResponse.json(
      {
        ok: false,
        code: "INTERNAL",
        message: "Failed to load changes.",
      },
      { status: 500 },
    );
  }
}
