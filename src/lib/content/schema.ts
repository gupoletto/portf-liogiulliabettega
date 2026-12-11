import { z } from "zod";

/**
 * Modelo de dados do site. Todo o conteúdo editável no painel /admin vive
 * em um único documento JSON validado por este schema.
 */

export const mediaSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["image", "video"]),
  url: z.url(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().max(300),
  /** data URL minúsculo usado como placeholder desfocado */
  blur: z.string().max(4000).optional(),
  /** imagem de capa para vídeos */
  poster: z.url().optional(),
});

export const galleryItemSchema = mediaSchema.extend({
  size: z.enum(["auto", "full", "half"]),
  caption: z.string().max(300),
});

export const projectSchema = z.object({
  id: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use apenas letras minúsculas, números e hífens"),
  title: z.string().min(1, "O projeto precisa de um título").max(120),
  category: z.string().max(80),
  year: z.string().max(20),
  client: z.string().max(120),
  summary: z.string().max(280),
  description: z.string().max(6000),
  cover: mediaSchema.nullable(),
  gallery: z.array(galleryItemSchema).max(200),
  tone: z.enum(["light", "dark"]),
  published: z.boolean(),
});

const linkSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(60),
  url: z.string().max(500),
});

const factSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(60),
  value: z.string().max(200),
});

export const contentSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string(),
  identity: z.object({
    name: z.string().min(1).max(80),
    role: z.string().max(80),
    location: z.string().max(80),
    timezone: z.string().max(60),
    logo: mediaSchema.nullable(),
  }),
  hero: z.object({
    /** texto da vinheta de abertura (preloader) */
    introTitle: z.string().max(60),
    /** banner/logo exibido no topo da tela inicial, sobre fundo preto */
    banner: mediaSchema.nullable(),
    /** frase grande ao redor da foto central; cada linha é uma linha, e a última fica depois da foto */
    headline: z.string().max(160),
    caption: z.string().max(200),
    images: z.array(mediaSchema).max(20),
  }),
  manifesto: z.object({
    enabled: z.boolean(),
    text: z.string().max(400),
    author: z.string().max(60),
    note: z.string().max(200),
  }),
  work: z.object({
    title: z.string().max(60),
    intro: z.string().max(400),
  }),
  archive: z.object({
    enabled: z.boolean(),
    title: z.string().max(60),
    intro: z.string().max(400),
    images: z.array(mediaSchema).max(120),
  }),
  about: z.object({
    title: z.string().max(60),
    headline: z.string().max(300),
    text: z.string().max(4000),
    portrait: mediaSchema.nullable(),
    facts: z.array(factSchema).max(12),
  }),
  contact: z.object({
    title: z.string().max(200),
    text: z.string().max(400),
    email: z.string().max(120),
    whatsapp: z.string().max(40),
    whatsappMessage: z.string().max(300),
  }),
  socials: z.array(linkSchema).max(12),
  seo: z.object({
    title: z.string().max(80),
    description: z.string().max(300),
    image: mediaSchema.nullable(),
  }),
  projects: z.array(projectSchema).max(100),
});

export type Media = z.infer<typeof mediaSchema>;
export type GalleryItem = z.infer<typeof galleryItemSchema>;
export type Project = z.infer<typeof projectSchema>;
export type SiteContent = z.infer<typeof contentSchema>;
export type SocialLink = SiteContent["socials"][number];
export type Fact = SiteContent["about"]["facts"][number];

/** Garante slugs únicos entre os projetos. */
export function findDuplicateSlug(projects: Project[]): string | null {
  const seen = new Set<string>();
  for (const p of projects) {
    if (seen.has(p.slug)) return p.slug;
    seen.add(p.slug);
  }
  return null;
}
