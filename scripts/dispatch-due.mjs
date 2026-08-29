const baseUrl = (process.env.APP_BASE_URL || "").trim();
const secret = (process.env.CRON_SECRET || process.env.TOOL_API_KEY || "").trim();

if (!baseUrl || !secret) {
  console.error("APP_BASE_URL and CRON_SECRET (or TOOL_API_KEY) are required");
  process.exit(1);
}

const endpoint = new URL("/api/calls/dispatch-due", baseUrl);
endpoint.searchParams.set("limit", process.env.DISPATCH_LIMIT || "15");
endpoint.searchParams.set(
  "concurrency",
  process.env.CALLPILOT_DISPATCH_CONCURRENCY || "15"
);

const response = await fetch(endpoint, {
  method: "POST",
  headers: { Authorization: `Bearer ${secret}` },
  signal: AbortSignal.timeout(55_000),
});

const body = await response.text();
console.log(`Dispatch scheduler returned ${response.status}: ${body}`);

if (!response.ok) process.exit(1);
