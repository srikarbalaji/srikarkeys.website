import type { NextConfig } from "next";

/**
 * Conservative security headers for every response.
 *
 * No Content-Security-Policy yet: Next injects inline bootstrap scripts, and a
 * nonce-based CSP needs its own review. These headers are safe for both the
 * public site and the portals.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
