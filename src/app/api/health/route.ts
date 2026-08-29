import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasOpenAiApiKey } from "@/lib/openai";
import { hasSchedulerSecret } from "@/lib/scheduler-auth";

export async function GET() {
  const checks: Record<string, "ok" | "error" | "disabled"> = {};
  let ready = true;

  // Database connectivity check
  try {
    await db.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
    ready = false;
  }

  // ElevenLabs configuration check
  const elevenLabsConfigured = Boolean(
    process.env.ELEVENLABS_API_KEY &&
    process.env.ELEVENLABS_AGENT_ID &&
    process.env.ELEVENLABS_PHONE_NUMBER_ID
  );
  checks.elevenlabs = elevenLabsConfigured ? "ok" : "error";
  if (!elevenLabsConfigured) ready = false;

  // AI insights have a local fallback, so OpenAI is optional for readiness.
  checks.openai = hasOpenAiApiKey() ? "ok" : "disabled";

  checks.scheduler = hasSchedulerSecret() ? "ok" : "error";
  if (!hasSchedulerSecret()) ready = false;

  const authRequired =
    process.env.ENABLE_BASIC_AUTH === "true" ||
    (process.env.NODE_ENV === "production" && process.env.ENABLE_BASIC_AUTH !== "false");
  const authConfigured = Boolean(
    process.env.BASIC_AUTH_USERNAME && process.env.BASIC_AUTH_PASSWORD
  );
  checks.authentication = authRequired
    ? authConfigured
      ? "ok"
      : "error"
    : "disabled";
  if (authRequired && !authConfigured) ready = false;

  return NextResponse.json(
    {
      status: ready ? "ok" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: ready ? 200 : 503 }
  );
}
