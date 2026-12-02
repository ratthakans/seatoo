import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@seatoo/domain", "@seatoo/server"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
