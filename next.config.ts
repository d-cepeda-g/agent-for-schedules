import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  turbopack: {
    root: process.cwd(),
  },
  allowedDevOrigins: [
    "127.0.0.1",
    "*.replit.dev",
    "*.repl.co",
    "*.replit.app",
    "*.janeway.replit.dev",
  ],
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
