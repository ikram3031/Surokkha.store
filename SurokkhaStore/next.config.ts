import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    root: import.meta.dirname,
  },
  devIndicators: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
