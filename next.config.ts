import type { NextConfig } from "next";

// The site is exported as plain static files and served by Caddy (see the
// Dockerfile and Caddyfile), so there is no Node.js server in production.
// Response headers, including the Content-Security-Policy, live in the Caddyfile.
const nextConfig: NextConfig = {
    reactStrictMode: true,
    output: "export",
    images: { unoptimized: true },
};

export default nextConfig;
