import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    serverActions: {
      // Allow the configured 5 MB logo plus multipart form overhead.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
