import type { NextConfig } from "next";

// Browser uploads go straight to the object store, so its origin must be allowed in connect-src.
const storageOrigins = (() => {
  if ((process.env.STORAGE_DRIVER ?? "local") !== "s3" || !process.env.S3_ENDPOINT) return "";
  try {
    const u = new URL(process.env.S3_ENDPOINT);
    return ` ${u.origin} https://*.${u.host}`; // path-style and virtual-host-style
  } catch { return ""; }
})();

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "style-src 'self' 'unsafe-inline'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
      "font-src 'self' data:",
      `connect-src 'self'${storageOrigins}`,
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Standalone for Docker / self-hosting; Vercel has its own output format.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  outputFileTracingIncludes: { "/**": ["./public/branding/**"] }, // keep the emblem available to server components
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};
export default nextConfig;
