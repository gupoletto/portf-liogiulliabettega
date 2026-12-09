import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const isPreview = process.env.VERCEL_ENV === "preview";
const BLOB = "https://*.public.blob.vercel-storage.com";
// barra de comentários da Vercel, só em deploys de preview
const VERCEL_LIVE = isPreview ? " https://vercel.live" : "";

/** Política de conteúdo: só o próprio site, o Blob e as fotos antigas do Wix. */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${VERCEL_LIVE}`,
  `style-src 'self' 'unsafe-inline'${VERCEL_LIVE}`,
  `img-src 'self' data: blob: ${BLOB} https://static.wixstatic.com${VERCEL_LIVE}`,
  `media-src 'self' blob: ${BLOB}`,
  `font-src 'self'${VERCEL_LIVE}`,
  // uploads vão do navegador direto para a API do Vercel Blob
  `connect-src 'self' https://vercel.com https://*.blob.vercel-storage.com${VERCEL_LIVE}${isDev ? " ws:" : ""}`,
  `frame-src 'self'${VERCEL_LIVE}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    remotePatterns: [
      // Mídias enviadas pelo painel (Vercel Blob)
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**", search: "" },
      // Fotos importadas do site antigo
      { protocol: "https", hostname: "static.wixstatic.com", pathname: "/media/**", search: "" },
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
