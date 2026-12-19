import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les packages du monorepo sont livrés en TypeScript source.
  transpilePackages: ["@kaoly/shared", "@kaoly/ui", "@kaoly/ml"],
};

export default nextConfig;
