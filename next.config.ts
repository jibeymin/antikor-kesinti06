import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CORS headers for public API routes are also enforced in route handlers,
  // and added here so OPTIONS / static JSON responses work cleanly cross-origin.
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization, X-Requested-With",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
