import type { NextConfig } from "next";

// Static export: the whole site is plain files, so it can be hosted anywhere
// (GitHub Pages, Cloudflare Pages, Vercel, the university's own server).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
};

export default nextConfig;
