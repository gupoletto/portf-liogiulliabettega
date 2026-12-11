"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useRef, useState, ViewTransition, type CSSProperties } from "react";
import type { GalleryItem, Project } from "@/lib/content/schema";
import { cn, pad, paragraphs } from "@/lib/utils";
import { useIntroDone } from "./intro-store";
import { Lightbox } from "./lightbox";
import { MediaView } from "./media";
import { ClipReveal, EXPO, FadeIn, ParallaxMedia, Rich, RevealText } from "./motion";

export function ProjectHero({ project, index, total }: { project: Project; index: number; total: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const introDone = useIntroDone();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.86]);
  const radius = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const portrait = !!project.cover && project.cover.height > project.cover.width * 1.05;

  const meta = [
    { label: "Categoria", value: project.category },
    { label: "Ano", value: project.year },
    { label: "Cliente / Local", value: project.client },
  ].filter((m) => m.value);

  return (
    <section data-tone="light" className="px-[var(--gutter)] pt-[calc(5rem+var(--safe-top))] md:pt-32">
      <div className="mb-8 flex items-center justify-between md:mb-10">
        <Link href="/#trabalhos" transitionTypes={["nav-back"]} className="label link-line -my-3 py-3">
          ← Trabalhos
        </Link>
        <span className="label text-fg-muted">
          Projeto {pad(index + 1)} / {pad(total)}
        </span>
      </div>

      <RevealText
        as="h1"
        text={project.title}
        play={introDone}
        stagger={0.08}
        className="font-serif text-[clamp(3.4rem,12.75vw,12.75rem)] leading-[0.82] tracking-[-0.025em]"
      />

      <div className="mt-10 grid gap-8 border-t border-line pt-6 md:grid-cols-12">
        <dl className="grid grid-cols-2 gap-6 md:col-span-6 md:grid-cols-3">
          {meta.map((m, i) => (
            <FadeIn key={m.label} delay={0.3 + i * 0.08}>
              <dt className="label text-fg-muted">{m.label}</dt>
              <dd className="mt-1.5">{m.value}</dd>
            </FadeIn>
          ))}
        </dl>
        {project.summary && (
          <FadeIn as="p" delay={0.45} className="font-serif text-xl leading-tight md:col-span-5 md:col-start-8 md:text-2xl">
            {project.summary}
          </FadeIn>
        )}
      </div>

      {project.cover && !portrait && (
        <div ref={ref} className="-mx-[var(--gutter)] mt-10 h-[75svh] md:mt-14 md:h-[110svh]">
          <motion.div className="h-full origin-top overflow-hidden" style={{ scale, borderRadius: radius }}>
            <ViewTransition name={`cover-${project.id}`} share="morph" default="none">
              <div className="relative h-full w-full">
                <ParallaxMedia media={project.cover} sizes="100vw" amount={6} preload />
              </div>
            </ViewTransition>
          </motion.div>
        </div>
      )}

      {portrait && project.cover ? (
        // Capa vertical: foto inteira ao lado do texto, sem cortes
        <div ref={ref} className="grid gap-10 py-[8vh] md:grid-cols-12 md:gap-[var(--gutter)] md:py-[12vh]">
          <div className="order-2 self-start md:sticky md:top-[16vh] md:order-1 md:col-span-4">
            <Description text={project.description} />
          </div>
          <div className="order-1 md:order-2 md:col-span-7 md:col-start-6">
            <ViewTransition name={`cover-${project.id}`} share="morph" default="none">
              <div
                className="relative w-full overflow-hidden"
                style={{ aspectRatio: `${project.cover.width} / ${project.cover.height}` }}
              >
                <ParallaxMedia media={project.cover} sizes="(max-width: 768px) 100vw, 58vw" amount={5} preload />
              </div>
            </ViewTransition>
          </div>
        </div>
      ) : (
        project.description && (
          <div className="grid py-[10vh] md:grid-cols-12 md:py-[16vh]">
            <div className="md:col-span-6 md:col-start-4">
              <Description text={project.description} large />
            </div>
          </div>
        )
      )}
    </section>
  );
}

function Description({ text, large }: { text: string; large?: boolean }) {
  if (!text) return null;
  return (
    <>
      <p className="label mb-6 text-fg-muted">( Sobre o projeto )</p>
      <div className={cn("space-y-6 leading-[1.7]", large ? "text-[1.05rem] md:text-[1.15rem]" : "text-[0.98rem]")}>
        {paragraphs(text).map((p, i) => (
          <FadeIn key={i} as="p" delay={i * 0.06}>
            {p}
          </FadeIn>
        ))}
      </div>
    </>
  );
}

type Row =
  | { kind: "full"; items: [number] }
  | { kind: "pair"; items: [number, number] }
  | { kind: "single"; items: [number]; align: "left" | "right" };

const isPortrait = (m: GalleryItem) => m.height > m.width * 1.05;
const isLandscape = (m: GalleryItem) => m.width > m.height * 1.15;

/** Monta a diagramação: horizontais em tela cheia, verticais em pares ou deslocadas. */
function layoutRows(items: GalleryItem[]): Row[] {
  const rows: Row[] = [];
  let singles = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const next = items[i + 1];
    const pairable = (m?: GalleryItem) => !!m && (m.size === "half" || (m.size === "auto" && !isLandscape(m)));

    if (item.size === "full" || (item.size === "auto" && isLandscape(item))) {
      rows.push({ kind: "full", items: [i] });
    } else if (pairable(item) && pairable(next) && (item.size === "half" || isPortrait(item))) {
      rows.push({ kind: "pair", items: [i, i + 1] });
      i++;
    } else {
      rows.push({ kind: "single", items: [i], align: singles++ % 2 === 0 ? "right" : "left" });
    }
  }
  return rows;
}

export function ProjectGallery({ items, tone }: { items: GalleryItem[]; tone: "light" | "dark" }) {
  const [open, setOpen] = useState<number | null>(null);
  const rows = layoutRows(items);
  if (!items.length) return null;

  const frame = (index: number, sizes: string, className?: string, style?: CSSProperties) => {
    const item = items[index];
    return (
      <figure className={className} style={style}>
        <ClipReveal>
          <button
            type="button"
            onClick={() => setOpen(index)}
            data-cursor="Ampliar"
            aria-label={`Ampliar ${item.alt || `imagem ${index + 1}`}`}
            className="group relative block w-full overflow-hidden bg-line"
            style={{ aspectRatio: `${item.width} / ${item.height}` }}
          >
            <span className="absolute inset-0 transition-transform duration-[1.4s] ease-expo group-hover:scale-[1.03]">
              {item.type === "video" ? (
                <MediaView media={item} sizes={sizes} />
              ) : (
                <ParallaxMedia media={item} sizes={sizes} amount={5} />
              )}
            </span>
          </button>
        </ClipReveal>
        <figcaption className="label mt-3 flex justify-between gap-4 text-fg-muted">
          <span>{item.caption}</span>
          <span>{pad(index + 1)}</span>
        </figcaption>
      </figure>
    );
  };

  return (
    <section data-tone={tone} className="px-[var(--gutter)] py-[10vh] md:py-[16vh]">
      <div className="flex flex-col gap-[7vh] md:gap-[16vh]">
        {rows.map((row) => {
          if (row.kind === "full") {
            const item = items[row.items[0]];
            return (
              <div key={item.id} className="mx-auto w-full" style={{ maxWidth: `calc(92svh * ${item.width / item.height})` }}>
                {frame(row.items[0], "100vw")}
              </div>
            );
          }
          if (row.kind === "pair") {
            return (
              <div key={items[row.items[0]].id} className="grid grid-cols-1 gap-[7vh] md:grid-cols-12 md:gap-[var(--gutter)]">
                {frame(row.items[0], "(max-width: 768px) 100vw, 45vw", "md:col-span-5 md:col-start-2")}
                {frame(row.items[1], "(max-width: 768px) 100vw, 45vw", "md:col-span-5 md:col-start-7 md:mt-[22vh]")}
              </div>
            );
          }
          return (
            <div key={items[row.items[0]].id} className="grid md:grid-cols-12">
              {frame(
                row.items[0],
                "(max-width: 768px) 100vw, 55vw",
                cn("md:col-span-6", row.align === "right" ? "md:col-start-7" : "md:col-start-2"),
              )}
            </div>
          );
        })}
      </div>

      <Lightbox items={items} index={open} onClose={() => setOpen(null)} onChange={setOpen} />
    </section>
  );
}

export function NextProject({ project }: { project: Project }) {
  return (
    <section data-tone="light" className="px-[var(--gutter)] pb-[8vh] pt-[12vh] md:pb-[10vh] md:pt-[18vh]">
      <Link
        href={`/projetos/${project.slug}`}
        transitionTypes={["nav-forward"]}
        data-cursor="Próximo"
        className="group block border-t border-line pt-8 transition-opacity active:opacity-70"
      >
        <p className="label mb-8 flex justify-between text-fg-muted">
          <span>( Próximo projeto )</span>
          <span>{project.category}</span>
        </p>
        <div className="grid items-end gap-8 md:grid-cols-12">
          <h2 className="font-serif text-[clamp(2.98rem,10.2vw,10.2rem)] leading-[0.82] tracking-[-0.02em] transition-transform duration-1000 ease-expo group-hover:translate-x-4 md:col-span-8">
            <Rich text={project.title} />
          </h2>
          {project.cover && (
            <div className="md:col-span-3 md:col-start-10">
              <ViewTransition name={`cover-${project.id}`} share="morph" default="none">
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  <motion.div
                    className="absolute inset-0"
                    initial={{ clipPath: "inset(18% 18% 18% 18%)" }}
                    whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.3, ease: EXPO }}
                  >
                    <MediaView media={project.cover} sizes="(max-width: 768px) 100vw, 25vw" />
                  </motion.div>
                </div>
              </ViewTransition>
            </div>
          )}
        </div>
      </Link>
    </section>
  );
}
