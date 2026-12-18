import { NextRequest, NextResponse } from "next/server";
import { ApiRouteError, apiErrorResponse, zodMessage } from "@/lib/reprobridge/api-error";
import { AssistantPostSchema } from "@/lib/reprobridge/types";
import { askAssistant, clearThread, getHistory } from "@/lib/reprobridge/services/assistant";

export async function GET(req: NextRequest) {
  try {
    const threadId = req.nextUrl.searchParams.get("threadId") ?? "default";
    return NextResponse.json({ messages: await getHistory(threadId) });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = AssistantPostSchema.safeParse(body);
    if (!parsed.success) throw new ApiRouteError("VALIDATION", zodMessage(parsed.error));
    const result = await askAssistant(parsed.data.threadId, parsed.data.message);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const threadId = req.nextUrl.searchParams.get("threadId") ?? "default";
    await clearThread(threadId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
