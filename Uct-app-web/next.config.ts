import type { NextConfig } from "next";
import { DEV_FRONTEND_ORIGIN } from './src/lib/dev-origin';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "api.dicebear.com",
        pathname: "/9.x/**",
      },
    ],
  },
  experimental: {
    agentUpgrade: "security",
  },
  allowedDevOrigins: [
    new URL(DEV_FRONTEND_ORIGIN).hostname,
    "tablet.example.test",
    "localhost",
    "127.0.0.1",
  ],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
