import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const concernSchema = z.object({
  componentId: z.string(),
  componentName: z.string(),
  stepTitle: z.string(),
  note: z.string(),
  reportedAt: z.string(),
});

const createSessionSchema = z.object({
  objectType: z.string().default("bicycle"),
  totalSteps: z.number().int().min(0),
  completedSteps: z.number().int().min(0),
  concernsCount: z.number().int().min(0),
  concerns: z.array(concernSchema).max(50).optional(),
  recommendation: z.enum(["incomplete", "caution", "complete"]),
  durationSec: z.number().int().min(0).default(0),
  language: z.enum(["en", "hi"]).default("en"),
});

type CreateSessionInput = z.infer<typeof createSessionSchema>;

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid request body";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }

  const data: CreateSessionInput = parsed.data;

  try {
    const session = await db.inspectionSession.create({
      data: {
        objectType: data.objectType,
        totalSteps: data.totalSteps,
        completedSteps: data.completedSteps,
        concernsCount: data.concernsCount,
        concernsJson: JSON.stringify(data.concerns ?? []),
        recommendation: data.recommendation,
        durationSec: data.durationSec,
        language: data.language,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        session: {
          id: session.id,
          objectType: session.objectType,
          totalSteps: session.totalSteps,
          completedSteps: session.completedSteps,
          concernsCount: session.concernsCount,
          recommendation: session.recommendation,
          durationSec: session.durationSec,
          language: session.language,
          createdAt: session.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to save session:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to save session" },
      { status: 500 }
    );
  }
}

export async function GET(): Promise<NextResponse> {
  try {
    const sessions = await db.inspectionSession.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        totalSteps: true,
        completedSteps: true,
        concernsCount: true,
        recommendation: true,
        durationSec: true,
        language: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ ok: true, sessions });
  } catch (error) {
    console.error("Failed to load sessions:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load sessions" },
      { status: 500 }
    );
  }
}
