import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les packages du monorepo sont livrés en TypeScript source.
  transpilePackages: ["@kaoly/shared", "@kaoly/ui", "@kaoly/ml"],
  // La page d'accueil est une page statique (public/landing/index.html), servie à la racine.
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/landing/index.html" }], afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
