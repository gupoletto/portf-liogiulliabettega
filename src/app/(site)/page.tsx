import { About } from "@/components/site/about";
import { PhotoGrid } from "@/components/site/photo-grid";
import { Hero } from "@/components/site/hero";
import { Manifesto } from "@/components/site/manifesto";
import { Work } from "@/components/site/work";
import { getContent } from "@/lib/content/store";

export default async function HomePage() {
  const content = await getContent();
  const { identity, hero, manifesto, work, archive, about } = content;
  const projects = content.projects.filter((p) => p.published);

  return (
    <>
      <Hero
        name={identity.name}
        role={identity.role}
        location={identity.location}
        caption={hero.caption}
        images={hero.images}
        banner={hero.banner}
        headline={hero.headline}
      />
      {manifesto.enabled && manifesto.text && (
        <Manifesto text={manifesto.text} author={manifesto.author} note={manifesto.note} />
      )}
      {projects.length > 0 && <Work title={work.title} intro={work.intro} projects={projects} />}
      {archive.enabled && archive.images.length > 0 && (
        <PhotoGrid title={archive.title} intro={archive.intro} images={archive.images} />
      )}
      <About
        title={about.title}
        headline={about.headline}
        text={about.text}
        portrait={about.portrait}
        facts={about.facts}
        name={identity.name}
      />
    </>
  );
}
