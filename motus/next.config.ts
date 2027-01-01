import type { NextConfig } from "next";

/**
 * MOTUS by Synthea — static export served from Hostinger (PHP/HTML hosting).
 * Server-side features (pre-orders, waiting list, admin) live in public/api
 * and public/admin as PHP, backed by MySQL.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  images: { unoptimized: true },
  experimental: { optimizePackageImports: ["lucide-react"] },
  turbopack: {
    // MOTUS is its own project inside the Synthea repository.
    root: process.cwd(),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
