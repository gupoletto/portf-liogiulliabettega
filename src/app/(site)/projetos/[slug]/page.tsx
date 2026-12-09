import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextProject, ProjectGallery, ProjectHero } from "@/components/site/project";
import { getPublishedProjects } from "@/lib/content/store";
import { plain } from "@/lib/utils";

/** Slug usado só para validar a rota no build quando não há projetos publicados. */
const PLACEHOLDER = "__sem-projetos";

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/projetos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = (await getPublishedProjects()).find((p) => p.slug === slug);
  if (!project) return {};
  const image = project.cover ?? project.gallery[0];
  return {
    title: plain(project.title),
    description: project.summary || project.description.slice(0, 160),
    openGraph: {
      title: plain(project.title),
      description: project.summary,
      images: image ? [{ url: image.url, width: image.width, height: image.height }] : undefined,
    },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projetos/[slug]">) {
  const { slug } = await params;
  const projects = await getPublishedProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();

  const project = projects[index];
  const next = projects.length > 1 ? projects[(index + 1) % projects.length] : null;

  return (
    <article>
      <ProjectHero project={project} index={index} total={projects.length} />
      <ProjectGallery items={project.gallery} tone={project.tone} />
      {next && <NextProject project={next} />}
    </article>
  );
}
