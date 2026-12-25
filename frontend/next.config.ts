import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname, ".."),
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async rewrites() {
    return [
      {
        source: "/",
        destination: "/dashboard?tab=market",
      },
    ];
  },
  async headers() {
    const baseCsp =
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https: http: wss: ws:; object-src 'none'; base-uri 'self';";
    const commonSecurityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-XSS-Protection", value: "1; mode=block" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    ];

    return [
      {
        source: "/((?!embed(?:/|$)).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          ...commonSecurityHeaders,
          { key: "Content-Security-Policy", value: `${baseCsp} frame-ancestors 'none';` },
        ],
      },
      {
        source: "/embed/:path*",
        headers: [
          ...commonSecurityHeaders,
          { key: "Content-Security-Policy", value: `${baseCsp} frame-ancestors *;` },
        ],
      },
    ];
  },
};

export default nextConfig;
