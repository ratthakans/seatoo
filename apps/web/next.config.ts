import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@seatoo/domain", "@seatoo/server", "@seatoo/design-tokens"],
  // Lint runs as its own CI stage (scripts/ci.sh … lint), not inside `next build`.
  eslint: { ignoreDuringBuilds: true },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
