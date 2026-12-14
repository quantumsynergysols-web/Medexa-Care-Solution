import type { NextConfig } from "next";

/**
 * Content-Security-Policy (SRS NFR-03). Everything is served from this origin: fonts are
 * self-hosted by next/font and no third-party scripts are loaded. 'unsafe-inline' is kept for
 * scripts and styles because the pages are pre-rendered (no per-request nonce) and Next.js
 * inlines its hydration data; the policy still blocks every external script, frame and request.
 * The vercel.live / Pusher hosts (Vercel's preview-comment toolbar) are added only when the site
 * is built on Vercel; the VPS build gets the strict policy.
 */
const onVercel = Boolean(process.env.VERCEL);
const vercel = (hosts: string) => (onVercel ? ` ${hosts}` : "");
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${vercel("https://vercel.live")}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${vercel("https://vercel.live https://vercel.com")}`,
  `font-src 'self' data:${vercel("https://vercel.live")}`,
  `connect-src 'self'${vercel("https://vercel.live wss://ws-us3.pusher.com")}`,
  `frame-src ${onVercel ? "https://vercel.live" : "'none'"}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
