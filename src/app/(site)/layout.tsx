import type { Metadata } from "next";
import { AdminPill } from "@/components/site/admin-pill";
import { Contact } from "@/components/site/contact";
import { Cursor } from "@/components/site/cursor";
import { Header } from "@/components/site/header";
import { Preloader } from "@/components/site/preloader";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { getContent } from "@/lib/content/store";
import { plain, whatsappLink } from "@/lib/utils";

function siteUrl() {
  const host = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return new URL("http://localhost:3000");
  return new URL(host.startsWith("http") ? host : `https://${host}`);
}

export async function generateMetadata(): Promise<Metadata> {
  const { seo, identity } = await getContent();
  const image = seo.image ? [{ url: seo.image.url, width: seo.image.width, height: seo.image.height }] : undefined;
  return {
    metadataBase: siteUrl(),
    title: { default: plain(seo.title), template: `%s — ${identity.name}` },
    description: seo.description,
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: identity.name,
      title: plain(seo.title),
      description: seo.description,
      images: image,
    },
    twitter: { card: "summary_large_image", title: plain(seo.title), description: seo.description, images: image },
  };
}

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const content = await getContent();
  const { identity, contact, socials, archive } = content;

  const nav = [
    { href: "/#trabalhos", label: content.work.title || "Trabalhos" },
    ...(archive.enabled && archive.images.length ? [{ href: "/#arquivo", label: archive.title || "Arquivo" }] : []),
    { href: "/#sobre", label: content.about.title || "Sobre" },
    { href: "/#contato", label: "Contato" },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: identity.name,
    jobTitle: identity.role,
    address: { "@type": "PostalAddress", addressLocality: identity.location },
    sameAs: socials.map((s) => s.url).filter((u) => u.startsWith("http")),
  };

  return (
    <SmoothScroll>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Preloader title={content.hero.introTitle} role={identity.role} />
      <Header
        name={identity.name}
        role={identity.role}
        location={identity.location}
        timezone={identity.timezone}
        logo={identity.logo}
        nav={nav}
        socials={socials}
        contactHref={whatsappLink(contact.whatsapp, contact.whatsappMessage)}
      />
      <main>{children}</main>
      <Contact
        title={contact.title}
        text={contact.text}
        email={contact.email}
        whatsapp={contact.whatsapp}
        whatsappMessage={contact.whatsappMessage}
        socials={socials}
        name={identity.name}
        location={identity.location}
        timezone={identity.timezone}
      />
      <Cursor />
      <div className="grain" aria-hidden />
      <AdminPill />
    </SmoothScroll>
  );
}
