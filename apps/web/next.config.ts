import type { NextConfig } from "next";

/**
 * S-9: security headers on every response. No page is meant to be framed (Stripe Checkout is a
 * redirect, the apps open pages in the system browser/webview, not an iframe).
 */
export const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  transpilePackages: ["@seatoo/domain", "@seatoo/server", "@seatoo/design-tokens"],
  // Lint runs as its own CI stage (scripts/ci.sh … lint), not inside `next build`.
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
