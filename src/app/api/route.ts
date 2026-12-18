import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, service: "reprobridge-ai", time: new Date().toISOString() });
}
