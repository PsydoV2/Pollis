import type { NextConfig } from "next";

// Deployed as a fully static site (out/). Routing for single polls uses the
// `?poll=<id>` query parameter, so no server or rewrites are required.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  // wagmi's Base Account connector pulls in @coinbase/cdp-sdk, which imports
  // optional x402 packages that aren't installed. Keeping it external stops
  // the prerender (SSR) bundle from trying to resolve them.
  serverExternalPackages: ["@coinbase/cdp-sdk"],
  // The repo root has its own lockfile (Hardhat); pin the app root explicitly.
  turbopack: { root: __dirname },
};

export default nextConfig;
