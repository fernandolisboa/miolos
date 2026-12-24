import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  transpilePackages: [
    "@miolos/ui",
    "@miolos/core",
    "@miolos/db",
    "@miolos/games",
    "@miolos/play",
  ],
  poweredByHeader: false,
  agentRules: false,
  headers: () =>
    Promise.resolve([
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ]),
};

export default nextConfig;
