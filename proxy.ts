import { NextRequest, NextResponse } from "next/server";

function unauthorizedResponse() {
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Call Scheduler"' },
  });
}

function configurationErrorResponse() {
  return new NextResponse("Basic authentication is enabled but not configured", {
    status: 503,
  });
}

function timingSafeCompare(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  if (bufA.byteLength !== bufB.byteLength) {
    // Still perform a comparison to consume constant time, then return false.
    const padded = new Uint8Array(bufA.byteLength);
    let dummy = 0;
    for (let i = 0; i < bufA.length; i++) {
      dummy |= bufA[i] ^ padded[i];
    }
    void dummy;
    return false;
  }
  let result = 0;
  for (let i = 0; i < bufA.length; i++) {
    result |= bufA[i] ^ bufB[i];
  }
  return result === 0;
}

function parseBasicAuth(authHeader: string): { username: string; password: string } | null {
  if (!authHeader.startsWith("Basic ")) return null;

  const encoded = authHeader.slice("Basic ".length).trim();
  let decoded = "";
  try {
    decoded = atob(encoded);
  } catch {
    return null;
  }
  const separator = decoded.indexOf(":");
  if (separator < 0) return null;

  const username = decoded.slice(0, separator);
  const password = decoded.slice(separator + 1);
  return { username, password };
}

function shouldSkip(pathname: string): boolean {
  if (pathname.startsWith("/_next/")) return true;
  if (pathname === "/favicon.ico") return true;
  if (pathname.startsWith("/api/elevenlabs/webhook")) return true;
  if (pathname.startsWith("/api/tools/")) return true;
  if (pathname.startsWith("/api/health")) return true;
  if (pathname.startsWith("/api/calls/dispatch-due")) return true;
  if (pathname.includes(".") && !pathname.startsWith("/api/")) return true;
  return false;
}

export function proxy(request: NextRequest) {
  if (shouldSkip(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const explicitlyEnabled = process.env.ENABLE_BASIC_AUTH === "true";
  const explicitlyDisabled = process.env.ENABLE_BASIC_AUTH === "false";
  const expectedUser = process.env.BASIC_AUTH_USERNAME;
  const expectedPass = process.env.BASIC_AUTH_PASSWORD;

  const enabled =
    explicitlyEnabled ||
    (process.env.NODE_ENV === "production" && !explicitlyDisabled);

  if (!enabled) return NextResponse.next();
  if (!expectedUser || !expectedPass) {
    console.error("[auth] Basic authentication is enabled but credentials are missing");
    return configurationErrorResponse();
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) return unauthorizedResponse();

  const parsed = parseBasicAuth(authHeader);
  if (!parsed) return unauthorizedResponse();

  if (
    !timingSafeCompare(parsed.username, expectedUser) ||
    !timingSafeCompare(parsed.password, expectedPass)
  ) {
    return unauthorizedResponse();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/:path*"],
};
