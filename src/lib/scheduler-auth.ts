import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

function safeEqual(expected: string, provided: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, providedBuffer);
}

function readBearerToken(request: NextRequest): string | null {
  const header = request.headers.get("authorization")?.trim();
  if (!header?.toLowerCase().startsWith("bearer ")) return null;
  return header.slice("Bearer ".length).trim() || null;
}

export function hasSchedulerSecret(): boolean {
  return Boolean((process.env.CRON_SECRET || process.env.TOOL_API_KEY || "").trim());
}

export function requireSchedulerSecret(request: NextRequest): NextResponse | null {
  const expected = (process.env.CRON_SECRET || process.env.TOOL_API_KEY || "").trim();
  if (!expected) {
    return NextResponse.json(
      { error: "CRON_SECRET or TOOL_API_KEY is not configured" },
      { status: 503 }
    );
  }

  const provided = readBearerToken(request);
  if (!provided || !safeEqual(expected, provided)) {
    return NextResponse.json({ error: "Unauthorized scheduler request" }, { status: 401 });
  }

  return null;
}
