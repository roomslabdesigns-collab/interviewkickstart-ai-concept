import type { NextConfig } from "next";

/**
 * GITHUB_PAGES=1 builds a static demo for GitHub Pages:
 * - output "export" (plain HTML/JS, no server)
 * - route handlers (app/api/**\/route.ts) are left out by only treating .tsx files as app files;
 *   the browser answers /api calls with demo logic instead (lib/static-demo.ts)
 * - BASE_PATH is the repo sub-path, e.g. /interviewkickstart-ai-concept
 */
const isPages = process.env.GITHUB_PAGES === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isPages
    ? {
        output: "export",
        basePath: process.env.BASE_PATH || undefined,
        trailingSlash: true,
        images: { unoptimized: true },
        pageExtensions: ["tsx"],
      }
    : {}),
};

export default nextConfig;
