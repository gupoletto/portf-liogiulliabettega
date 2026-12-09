import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content/store";
import { siteOrigin } from "./robots";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin() ?? "http://localhost:3000";
  const content = await getContent();
  const lastModified = new Date(content.updatedAt);
  return [
    { url: origin, lastModified, priority: 1 },
    ...content.projects
      .filter((p) => p.published)
      .map((p) => ({ url: `${origin}/projetos/${p.slug}`, lastModified, priority: 0.8 })),
  ];
}
