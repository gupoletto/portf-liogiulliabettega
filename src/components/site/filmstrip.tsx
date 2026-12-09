"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Media } from "@/lib/content/schema";
import { cn, pad } from "@/lib/utils";
import { Lightbox } from "./lightbox";
import { MediaView } from "./media";
import { FadeIn, RevealText } from "./motion";
import { DESKTOP_QUERY, useMediaQuery } from "./portal";

/** Alturas alternadas para dar ritmo à película. */
const HEIGHTS = [58, 44, 52, 40, 62, 48, 54];

type Props = { title: string; intro: string; images: Media[] };

/**
 * Arquivo: uma película de fotos.
 * No computador, avança na horizontal conforme o scroll vertical (e a velocidade inclina os quadros).
 * No celular, é um carrossel para deslizar com o dedo — sem prender a rolagem da página.
 */
export function Filmstrip(props: Props) {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      {desktop && !reduce ? (
        <PinnedStrip {...props} onOpen={setOpen} />
      ) : (
        <SwipeStrip {...props} onOpen={setOpen} />
      )}
      <Lightbox items={props.images} index={open} onClose={() => setOpen(null)} onChange={setOpen} />
    </>
  );
}

function Header({ title, intro, count }: { title: string; intro: string; count: number }) {
  return (
    <header className="mb-[5vh] flex items-end justify-between gap-6 px-[var(--gutter)]">
      <div>
        <p className="label mb-4 text-fg-muted">( {pad(count)} frames )</p>
        <RevealText
          as="h2"
          text={title}
          className="font-serif text-[clamp(3.2rem,8vw,8rem)] leading-[0.85] tracking-[-0.02em]"
        />
      </div>
      <FadeIn as="p" className="hidden max-w-xs text-sm leading-relaxed text-fg-muted md:block">
        {intro}
      </FadeIn>
    </header>
  );
}

function Frame({
  media,
  index,
  height,
  onOpen,
  skew,
  className,
}: {
  media: Media;
  index: number;
  height: string;
  onOpen: (i: number) => void;
  skew?: MotionValue<number>;
  className?: string;
}) {
  return (
    <motion.figure className={cn("shrink-0", className)} style={skew ? { skewX: skew } : undefined}>
      <button
        type="button"
        onClick={() => onOpen(index)}
        data-cursor="Ampliar"
        aria-label={`Ampliar foto ${index + 1}${media.alt ? `: ${media.alt}` : ""}`}
        className="group relative block overflow-hidden bg-white/5 transition-transform duration-300 active:scale-[0.98]"
        style={{ height, aspectRatio: `${media.width} / ${media.height}` }}
      >
        <span className="absolute inset-0 transition-transform duration-[1.2s] ease-expo group-hover:scale-[1.06]">
          <MediaView media={media} sizes="(max-width: 768px) 75vw, 30vw" />
        </span>
      </button>
      <figcaption className="label mt-3 flex justify-between gap-4 text-fg-muted">
        <span>{pad(index + 1)}A</span>
        <span className="text-safelight">▸</span>
      </figcaption>
    </motion.figure>
  );
}

/* ---------------- Computador: película presa ao scroll ---------------- */

function PinnedStrip({ title, intro, images, onOpen }: Props & { onOpen: (i: number) => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const skew = useSpring(useTransform(velocity, [-3000, 3000], [7, -7], { clamp: true }), {
    stiffness: 260,
    damping: 40,
  });

  return (
    <section
      id="arquivo"
      ref={sectionRef}
      data-tone="dark"
      className="relative"
      style={{ height: `calc(100svh + ${distance}px)` }}
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden">
        <Header title={title} intro={intro} count={images.length} />
        <motion.div
          ref={trackRef}
          className="flex w-max items-center gap-[2.2vw] px-[var(--gutter)] will-change-transform"
          style={{ x }}
        >
          {images.map((media, i) => (
            <Frame
              key={media.id}
              media={media}
              index={i}
              onOpen={onOpen}
              skew={skew}
              height={`min(${HEIGHTS[i % HEIGHTS.length]}svh, ${HEIGHTS[i % HEIGHTS.length] * 1.1}vw + 18svh)`}
            />
          ))}
        </motion.div>
        <div className="mx-[var(--gutter)] mt-[5vh] h-px bg-line">
          <motion.div className="h-px origin-left bg-fg" style={{ scaleX: progress }} />
        </div>
      </div>
    </section>
  );
}

/* ---------------- Celular: carrossel de deslizar ---------------- */

function SwipeStrip({ title, intro, images, onOpen }: Props & { onOpen: (i: number) => void }) {
  const railRef = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const smooth = useSpring(progress, { stiffness: 200, damping: 30 });
  const [current, setCurrent] = useState(0);
  const [touched, setTouched] = useState(false);

  const onScroll = () => {
    const rail = railRef.current;
    if (!rail) return;
    const max = rail.scrollWidth - rail.clientWidth;
    const p = max > 0 ? rail.scrollLeft / max : 0;
    progress.set(p);
    setCurrent(Math.round(p * (images.length - 1)));
    if (!touched && rail.scrollLeft > 8) setTouched(true);
  };

  return (
    <section id="arquivo" data-tone="dark" className="relative py-[14vh]">
      <Header title={title} intro={intro} count={images.length} />
      <p className="mb-6 px-[var(--gutter)] text-[0.95rem] leading-relaxed text-fg-muted md:hidden">{intro}</p>

      <div
        ref={railRef}
        onScroll={onScroll}
        data-lenis-prevent
        className="no-scrollbar flex snap-x snap-mandatory items-end gap-3 overflow-x-auto overscroll-x-contain scroll-px-[var(--gutter)] px-[var(--gutter)]"
      >
        {images.map((media, i) => (
          <Frame
            key={media.id}
            media={media}
            index={i}
            onOpen={onOpen}
            className="snap-start"
            height={`min(${HEIGHTS[i % HEIGHTS.length] + 6}svh, ${media.height / media.width > 1 ? 112 : 62}vw)`}
          />
        ))}
        {/* respiro no fim para a última foto poder encaixar à esquerda */}
        <span aria-hidden className="w-[30vw] shrink-0" />
      </div>

      <div className="mt-6 flex items-center gap-4 px-[var(--gutter)]">
        <span className="label tabular-nums text-fg-muted">
          {pad(current + 1)} / {pad(images.length)}
        </span>
        <div className="h-px flex-1 bg-line">
          <motion.div className="h-px origin-left bg-fg" style={{ scaleX: smooth }} />
        </div>
        <motion.span
          className="label text-fg-muted"
          animate={{ opacity: touched ? 0 : 1, x: touched ? 0 : [0, 6, 0] }}
          transition={touched ? { duration: 0.4 } : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        >
          Deslize →
        </motion.span>
      </div>
    </section>
  );
}
