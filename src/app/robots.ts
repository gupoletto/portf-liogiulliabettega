import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: siteOrigin() ? `${siteOrigin()}/sitemap.xml` : undefined,
  };
}

export function siteOrigin() {
  const host = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return null;
  return (host.startsWith("http") ? host : `https://${host}`).replace(/\/$/, "");
}
