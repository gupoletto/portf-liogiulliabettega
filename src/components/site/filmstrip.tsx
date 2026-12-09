"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Media } from "@/lib/content/schema";
import { pad } from "@/lib/utils";
import { Lightbox } from "./lightbox";
import { MediaView } from "./media";
import { FadeIn, RevealText } from "./motion";

/** Alturas alternadas para dar ritmo à película. */
const HEIGHTS = [58, 44, 52, 40, 62, 48, 54];

/**
 * Arquivo: uma película horizontal que avança com o scroll vertical.
 * A velocidade do scroll inclina levemente os quadros.
 */
export function Filmstrip({ title, intro, images }: { title: string; intro: string; images: Media[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [distance, setDistance] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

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
      style={{ height: reduce ? "auto" : `calc(100svh + ${distance}px)` }}
    >
      <div className={reduce ? "py-[14vh]" : "sticky top-0 flex h-svh flex-col justify-center overflow-hidden"}>
        <header className="mb-[5vh] flex items-end justify-between gap-6 px-[var(--gutter)]">
          <div>
            <p className="label mb-4 text-fg-muted">( {pad(images.length)} frames )</p>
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

        <motion.div
          ref={trackRef}
          className={reduce ? "flex gap-4 overflow-x-auto px-[var(--gutter)]" : "flex w-max items-center gap-[2.2vw] px-[var(--gutter)] will-change-transform"}
          style={reduce ? undefined : { x }}
        >
          {images.map((media, i) => {
            const height = HEIGHTS[i % HEIGHTS.length];
            return (
              <motion.figure key={media.id} className="shrink-0" style={reduce ? undefined : { skewX: skew }}>
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  data-cursor="Ampliar"
                  aria-label={`Ampliar foto ${i + 1}${media.alt ? `: ${media.alt}` : ""}`}
                  className="group relative block overflow-hidden bg-white/5"
                  style={{
                    height: `min(${height}svh, ${height * 1.1}vw + 18svh)`,
                    aspectRatio: `${media.width} / ${media.height}`,
                  }}
                >
                  <span className="absolute inset-0 transition-transform duration-[1.2s] ease-expo group-hover:scale-[1.06]">
                    <MediaView media={media} sizes="(max-width: 768px) 60vw, 30vw" />
                  </span>
                </button>
                <figcaption className="label mt-3 flex justify-between gap-4 text-fg-muted">
                  <span>{pad(i + 1)}A</span>
                  <span className="text-safelight">▸</span>
                </figcaption>
              </motion.figure>
            );
          })}
        </motion.div>

        {!reduce && (
          <div className="mx-[var(--gutter)] mt-[5vh] h-px bg-line">
            <motion.div className="h-px origin-left bg-fg" style={{ scaleX: progress }} />
          </div>
        )}
      </div>

      <Lightbox items={images} index={open} onClose={() => setOpen(null)} onChange={setOpen} />
    </section>
  );
}
