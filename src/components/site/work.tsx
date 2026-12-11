"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import type { Project } from "@/lib/content/schema";
import { cn, pad } from "@/lib/utils";
import { MediaView } from "./media";
import { ClipReveal, EXPO, FadeIn, ParallaxMedia, Rich, RevealText } from "./motion";
import { Portal } from "./portal";

type View = "grid" | "list";

export function Work({ title, intro, projects }: { title: string; intro: string; projects: Project[] }) {
  const [view, setView] = useState<View>("grid");

  return (
    <section id="trabalhos" data-tone="light" className="relative px-[var(--gutter)] pb-[12vh] pt-[14vh] md:pb-[16vh] md:pt-[22vh]">
      <header className="mb-[8vh] grid gap-8 md:mb-[12vh] md:grid-cols-12 md:items-end">
        <h2 className="flex items-start gap-3 font-serif text-[clamp(3.4rem,11.05vw,11.05rem)] leading-[0.8] tracking-[-0.02em] md:col-span-7">
          <RevealText text={title} />
          <span className="label mt-3 text-fg-muted">({pad(projects.length)})</span>
        </h2>
        <div className="flex flex-col gap-8 md:col-span-5 md:items-end">
          <FadeIn as="p" className="max-w-sm text-[0.95rem] leading-relaxed text-fg-muted md:text-right">
            {intro}
          </FadeIn>
          <div className="label flex gap-1 rounded-full border border-line p-1" role="tablist" aria-label="Visualização">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className="relative rounded-full px-5 py-3 transition-colors md:pointer-fine:px-4 md:pointer-fine:py-2"
              >
                {view === v && (
                  <motion.span
                    layoutId="view-pill"
                    className="absolute inset-0 rounded-full bg-fg"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className={cn("relative transition-colors duration-300", view === v && "text-bg")}>
                  {v === "grid" ? "Grade" : "Lista"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.6, ease: EXPO }}
        >
          {view === "grid" ? <WorkGrid projects={projects} /> : <WorkList projects={projects} />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/** Posições alternadas numa grade de 12 colunas para um ritmo editorial. */
const GRID_SLOTS = [
  "md:col-span-7",
  "md:col-start-9 md:col-span-4 md:mt-[34vh]",
  "md:col-start-2 md:col-span-5 md:-mt-[6vh]",
  "md:col-start-8 md:col-span-5 md:mt-[20vh]",
];

function WorkGrid({ projects }: { projects: Project[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-[var(--gutter)] gap-y-[8vh] md:grid-cols-12 md:gap-y-[14vh]">
      {projects.map((project, i) => (
        <li key={project.id} className={GRID_SLOTS[i % GRID_SLOTS.length]}>
          <ProjectCard project={project} index={i} />
        </li>
      ))}
    </ul>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  return (
    <Link
      href={`/projetos/${project.slug}`}
      transitionTypes={["nav-forward"]}
      data-cursor="Ver projeto"
      className="group block transition-transform duration-300 active:scale-[0.985]"
    >
      <ClipReveal>
        <ViewTransition name={`cover-${project.id}`} share="morph" default="none">
          <div className="relative aspect-[4/5] overflow-hidden bg-line">
            {project.cover && (
              <div className="absolute inset-0 transition-transform duration-[1.4s] ease-expo group-hover:scale-[1.045]">
                <ParallaxMedia media={project.cover} sizes="(max-width: 768px) 100vw, 50vw" />
              </div>
            )}
            <span className="absolute inset-0 bg-ink/0 transition-colors duration-700 group-hover:bg-ink/10" />
          </div>
        </ViewTransition>
      </ClipReveal>
      <div className="mt-5 grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1">
        <span className="label text-fg-muted">{pad(index + 1)}</span>
        <h3 className="font-serif text-[clamp(1.7rem,2.89vw,2.89rem)] leading-none transition-transform duration-700 ease-expo group-hover:translate-x-2">
          <Rich text={project.title} />
        </h3>
        <span />
        <p className="label text-fg-muted">
          {[project.category, project.year].filter(Boolean).join(" — ")}
        </p>
      </div>
    </Link>
  );
}

/** Lista tipográfica com prévia flutuante que segue o cursor. */
function WorkList({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 160, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 160, damping: 22, mass: 0.6 });
  const velocity = useVelocity(sx);
  const rotate = useSpring(useTransform(velocity, [-2000, 2000], [-10, 10], { clamp: true }), {
    stiffness: 200,
    damping: 30,
  });

  return (
    <div
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        x.set(e.clientX);
        y.set(e.clientY);
      }}
      onPointerLeave={() => setActive(null)}
    >
      <ul className="group/list border-t border-line">
        {projects.map((project, i) => (
          <li key={project.id} className="border-b border-line">
            <Link
              href={`/projetos/${project.slug}`}
              transitionTypes={["nav-forward"]}
              data-cursor="Abrir"
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="group grid grid-cols-[auto_1fr] items-center gap-x-5 py-5 transition-opacity active:opacity-60 duration-500 group-hover/list:opacity-35 hover:!opacity-100 md:grid-cols-12 md:py-9"
            >
              <span className="label text-fg-muted md:col-span-1">{pad(i + 1)}</span>
              <span className="flex items-center gap-4 md:col-span-6">
                {project.cover && (
                  <span className="relative block aspect-[4/5] w-14 shrink-0 overflow-hidden md:hidden">
                    <MediaView media={project.cover} sizes="56px" />
                  </span>
                )}
                <span className="font-serif text-[clamp(1.87rem,5.1vw,5.52rem)] leading-[0.9] transition-transform duration-700 ease-expo group-hover:translate-x-4">
                  <Rich text={project.title} />
                </span>
              </span>
              <span className="label hidden text-fg-muted md:col-span-3 md:block">{project.category}</span>
              <span className="label hidden text-right text-fg-muted md:col-span-2 md:block">{project.year}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Portal>
        <motion.div
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-30 hidden md:block"
          style={{ x: sx, y: sy, rotate }}
        >
          <AnimatePresence>
            {active !== null && (
              <motion.div
                className="relative -ml-[11vw] -mt-[14vw] aspect-[4/5] w-[22vw] overflow-hidden"
                initial={{ opacity: 0, scale: 0.6, clipPath: "inset(30% 30% 30% 30%)" }}
                animate={{ opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" }}
                exit={{ opacity: 0, scale: 0.7, clipPath: "inset(30% 30% 30% 30%)" }}
                transition={{ duration: 0.6, ease: EXPO }}
              >
                {projects.map((project, i) =>
                  project.cover ? (
                    <motion.div
                      key={project.id}
                      className="absolute inset-0"
                      initial={false}
                      animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1 : 1.12 }}
                      transition={{ duration: 0.6, ease: EXPO }}
                    >
                      <MediaView media={project.cover} sizes="22vw" />
                    </motion.div>
                  ) : null,
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </Portal>
    </div>
  );
}
