import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const [totalCalls, pendingCalls, completedCalls, evaluationCount, upcomingCalls, recentEvaluations, recentInbound] =
      await Promise.all([
        db.scheduledCall.count(),
        db.scheduledCall.count({ where: { status: "pending" } }),
        db.scheduledCall.count({ where: { status: "completed" } }),
        db.callEvaluation.count(),
        db.scheduledCall.findMany({
          where: { status: "pending" },
          orderBy: { scheduledAt: "asc" },
          take: 5,
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            evaluation: { select: { id: true, result: true } },
          },
        }),
        db.callEvaluation.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            scheduledCall: {
              include: {
                customer: { select: { id: true, name: true, phone: true } },
              },
            },
          },
        }),
        db.inboundCall.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            callerPhone: true,
            status: true,
            intent: true,
            sentiment: true,
            followUpNeeded: true,
            duration: true,
            createdAt: true,
            customer: { select: { id: true, name: true } },
          },
        }),
      ]);

    return NextResponse.json({
      stats: {
        totalCalls,
        pending: pendingCalls,
        completed: completedCalls,
      },
      hasPriorCalls: completedCalls > 0 || evaluationCount > 0,
      upcomingCalls,
      recentEvaluations,
      recentInbound,
    });
  } catch (error) {
    console.error("[dashboard-overview:GET]", error);
    return NextResponse.json({ error: "Failed to load dashboard overview" }, { status: 500 });
  }
}
