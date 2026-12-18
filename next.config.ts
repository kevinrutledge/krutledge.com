import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export lets Cloudflare Pages serve the site at $0/mo with unlimited bandwidth.
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
