import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isInboundCallStatus } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const status = searchParams.get("status");
    const search = searchParams.get("q")?.trim();
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize")) || 25));

    const where: Record<string, unknown> = {};

    if (status && status !== "all") {
      if (!isInboundCallStatus(status)) {
        return NextResponse.json({ error: "Invalid inbound call status" }, { status: 400 });
      }
      where.status = status;
    }

    if (search) {
      where.OR = [
        { callerPhone: { contains: search, mode: "insensitive" } },
        { intent: { contains: search, mode: "insensitive" } },
        { summary: { contains: search, mode: "insensitive" } },
        { customer: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [items, total] = await Promise.all([
      db.inboundCall.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          actionItems: { select: { id: true, title: true, completed: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.inboundCall.count({ where }),
    ]);

    return NextResponse.json({
      items,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    console.error("[inbound-calls:GET]", error);
    return NextResponse.json({ error: "Failed to fetch inbound calls" }, { status: 500 });
  }
}
