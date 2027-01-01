import type { NextConfig } from "next";

// The GitHub Pages workflow sets GITHUB_PAGES=true and NEXT_PUBLIC_BASE_PATH=/inhaler-coach,
// so the same app can be exported as a static site under the project subpath.
const isPagesBuild = process.env.GITHUB_PAGES === "true";
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Dev-only origins used by the Freebuff preview proxy.
  allowedDevOrigins: ["*.agent37.app", "*.freebuff.site", "localhost", "127.0.0.1"],
  ...(isPagesBuild
    ? {
        output: "export" as const,
        basePath,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        // Response headers need a Node server, so they are only set outside the static export.
        async headers() {
          return [
            {
              source: "/models/:path*",
              headers: [
                { key: "Cache-Control", value: "public, max-age=3600" },
                { key: "Access-Control-Allow-Origin", value: "*" },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
