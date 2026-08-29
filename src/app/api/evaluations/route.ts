import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

function parseLimit(value: string | null): number {
  if (!value) return DEFAULT_LIMIT;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
}

export async function GET(request: NextRequest) {
  try {
    const limit = parseLimit(request.nextUrl.searchParams.get("limit"));
    const evaluations = await db.callEvaluation.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        scheduledCall: {
          include: {
            customer: { select: { id: true, name: true, phone: true } },
          },
        },
      },
    });

    return NextResponse.json(evaluations);
  } catch (error) {
    console.error("[evaluations:GET]", error);
    return NextResponse.json({ error: "Failed to fetch evaluations" }, { status: 500 });
  }
}
