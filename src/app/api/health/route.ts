import { NextResponse } from "next/server";

/** Lightweight liveness probe for dev watchdog and deploy checks. */
export function GET() {
  return NextResponse.json({ ok: true });
}
