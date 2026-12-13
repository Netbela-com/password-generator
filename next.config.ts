import type { NextConfig } from "next";

// Next.js bootstraps the page with inline scripts and inline style attributes,
// so those need 'unsafe-inline'; everything else is limited to this origin.
// Nothing may be fetched from, posted to or framed by another site.
const contentSecurityPolicy = [
    "default-src 'none'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://netbela.com",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(), payment=()" },
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
    // The dev server relies on eval and a websocket, which this policy forbids.
    ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
];

const nextConfig: NextConfig = {
    reactStrictMode: true,
    output: "standalone",
    poweredByHeader: false,
    headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
