import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  const call = await db.inboundCall.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true, phone: true, email: true } },
      actionItems: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!call) {
    return NextResponse.json({ error: "Inbound call not found" }, { status: 404 });
  }

  return NextResponse.json(call);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  const existing = await db.inboundCall.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Inbound call not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const data: Record<string, unknown> = {};

  if (typeof body.followUpNeeded === "boolean") data.followUpNeeded = body.followUpNeeded;
  if (typeof body.followUpNotes === "string") data.followUpNotes = body.followUpNotes;
  if (typeof body.customerId === "string") {
    const customerId = body.customerId.trim();
    if (customerId) {
      const customer = await db.customer.findUnique({
        where: { id: customerId },
        select: { id: true },
      });
      if (!customer) {
        return NextResponse.json({ error: "Customer not found" }, { status: 404 });
      }
      data.customerId = customer.id;
    } else {
      data.customerId = null;
    }
  }
  if (typeof body.intent === "string") data.intent = body.intent;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const updated = await db.inboundCall.update({
    where: { id },
    data,
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      actionItems: true,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  const existing = await db.inboundCall.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Inbound call not found" }, { status: 404 });
  }

  await db.inboundCall.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
