"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Media } from "@/lib/content/schema";
import { pad } from "@/lib/utils";
import { useIntroDone } from "./intro-store";
import { MediaView } from "./media";
import { EXPO, QUART, RevealText } from "./motion";

type Props = {
  name: string;
  role: string;
  location: string;
  caption: string;
  images: Media[];
};

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** Tamanho da moldura do visor para uma janela. */
function frameSize(w: number, h: number) {
  const fw = w < 768 ? w * 0.64 : Math.min(w * 0.27, 460);
  return { w: fw, h: Math.min(fw * 1.3, h * 0.62) };
}

/**
 * Abertura: o nome em duas linhas e um visor de câmera no centro com as fotos
 * se alternando. Ao rolar, o visor se abre até ocupar a tela inteira.
 */
export function Hero({ name, role, location, caption, images }: Props) {
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const introDone = useIntroDone();
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  const [current, setCurrent] = useState(0);

  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.join(" ");

  // Dimensões do palco (100svh) como motion values, para os transforms se recalcularem.
  // Medir o palco, e não a janela, evita saltos quando a barra do navegador do celular encolhe.
  const vw = useMotionValue(viewport.w);
  const vh = useMotionValue(viewport.h);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setViewport({ w: width, h: height });
      vw.set(width);
      vh.set(height);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [vw, vh]);

  // Troca de foto no visor
  useEffect(() => {
    if (!introDone || reduce || images.length < 2) return;
    const id = setInterval(() => setCurrent((c) => (c + 1) % images.length), 3400);
    return () => clearInterval(id);
  }, [introDone, reduce, images.length]);

  // Entrada do visor após o preloader
  const enter = useMotionValue(reduce ? 1 : 0);
  useEffect(() => {
    if (introDone) animate(enter, 1, { duration: 1.5, ease: QUART, delay: 0.25 });
  }, [introDone, enter]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const open = useTransform(scrollYProgress, [0.02, 0.72], [0, 1], { clamp: true });

  const { w: frameW, h: frameH } = frameSize(viewport.w, viewport.h);

  // O visor cresce do tamanho da moldura até a tela inteira; antes da entrada é só uma linha.
  const boxW = useTransform([open, vw, vh], ([o, w, h]: number[]) => {
    const f = frameSize(w, h);
    return f.w + (w - f.w) * ease(o);
  });
  const boxH = useTransform([open, enter, vw, vh], ([o, e, w, h]: number[]) => {
    const f = frameSize(w, h);
    return Math.max(1, (f.h + (h - f.h) * ease(o)) * e);
  });
  const radius = useTransform(open, (o) => 4 * (1 - ease(o)));
  const imageScale = useTransform(open, [0, 1], [1.12, 1]);
  const firstX = useTransform(open, [0, 1], ["0vw", "-38vw"]);
  const lastX = useTransform(open, [0, 1], ["0vw", "38vw"]);
  const nameOpacity = useTransform(open, [0, 0.55], [1, 0]);
  const chromeOpacity = useTransform(open, [0, 0.12], [1, 0]);
  const captionOpacity = useTransform(open, [0.75, 1], [0, 1]);
  const captionY = useTransform(open, [0.75, 1], [40, 0]);
  const shade = useTransform(open, [0.6, 1], [0, 0.45]);

  const active = images[current];

  return (
    <section
      id="topo"
      ref={ref}
      data-tone="light"
      className={reduce ? "relative h-svh" : "relative h-[200svh] md:h-[235svh]"}
    >
      {/* fundo próprio: o sticky isola o mix-blend do nome */}
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden bg-bg">
        {/* Visor com as fotos */}
        <motion.div
          className="absolute left-1/2 top-1/2 z-10 overflow-hidden bg-ink"
          style={{ width: boxW, height: boxH, borderRadius: radius, x: "-50%", y: "-50%" }}
        >
          <motion.div className="absolute inset-0" style={{ scale: reduce ? 1 : imageScale }}>
            {images.map((media, i) => (
              <motion.div
                key={media.id}
                className="absolute inset-0"
                initial={false}
                animate={{
                  clipPath: i === current ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
                  zIndex: i === current ? 2 : i === (current - 1 + images.length) % images.length ? 1 : 0,
                }}
                transition={{
                  clipPath: i === current ? { duration: 1.2, ease: QUART } : { duration: 0, delay: 1.2 },
                  zIndex: { duration: 0 },
                }}
              >
                <motion.div
                  className="absolute inset-0"
                  initial={false}
                  animate={{ scale: i === current ? 1 : 1.15 }}
                  transition={{ duration: i === current ? 2.4 : 0, ease: EXPO, delay: i === current ? 0 : 1.2 }}
                >
                  <MediaView media={media} sizes="100vw" preload={i === 0} eager quality={85} className="[&_img]:object-[50%_32%]" />
                </motion.div>
              </motion.div>
            ))}
          </motion.div>
          <motion.div className="absolute inset-0 z-10 bg-gradient-to-t from-black to-transparent" style={{ opacity: shade }} />
          <motion.p
            className="absolute bottom-[calc(var(--gutter)+var(--safe-bottom))] left-[var(--gutter)] z-20 max-w-[18ch] font-serif text-[clamp(2rem,4.6vw,4.5rem)] leading-[0.95] text-paper"
            style={{ opacity: captionOpacity, y: captionY }}
          >
            {caption}
          </motion.p>
        </motion.div>

        {/* Marcas de visor e legenda da foto atual */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 text-fg"
          style={{ width: frameW + 28, height: frameH + 28, x: "-50%", y: "-50%", opacity: chromeOpacity }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={introDone ? { opacity: 1, scale: 1 } : undefined}
            transition={{ duration: 1.2, ease: EXPO, delay: 0.9 }}
          >
            {(["left-0 top-0 border-l border-t", "right-0 top-0 border-r border-t", "left-0 bottom-0 border-l border-b", "right-0 bottom-0 border-r border-b"] as const).map((pos) => (
              <span key={pos} className={`absolute h-4 w-4 border-current ${pos}`} />
            ))}
            <span className="label absolute -top-6 left-0 flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-safelight" />
              Frame {pad(current + 1)} / {pad(images.length)}
            </span>
            <span className="label absolute -bottom-6 right-0 max-w-full truncate text-right text-fg-muted">
              {active?.alt}
            </span>
          </motion.div>
        </motion.div>

        {/* Nome */}
        <motion.div
          className="pointer-events-none absolute left-[var(--gutter)] top-[17svh] z-30 text-white mix-blend-difference md:top-[13svh]"
          style={{ x: firstX, opacity: nameOpacity }}
        >
          <RevealText
            as="h1"
            text={first}
            play={introDone}
            stagger={0.08}
            className="font-serif text-[19vw] leading-[0.82] tracking-[-0.02em] md:text-[15vw]"
          />
        </motion.div>
        {last && (
          <motion.div
            className="pointer-events-none absolute bottom-[15svh] right-[var(--gutter)] z-30 text-white mix-blend-difference md:bottom-[9svh]"
            style={{ x: lastX, opacity: nameOpacity }}
          >
            <RevealText
              as="p"
              text={`*${last}*`}
              play={introDone}
              delay={0.15}
              stagger={0.08}
              className="font-serif text-[19vw] leading-[0.82] tracking-[-0.02em] md:text-[15vw]"
            />
          </motion.div>
        )}

        {/* Rodapé da abertura */}
        <motion.div
          className="absolute inset-x-0 bottom-0 z-30 grid grid-cols-2 items-end px-[var(--gutter)] pb-[calc(1.25rem+var(--safe-bottom))] md:grid-cols-3"
          style={{ opacity: chromeOpacity }}
        >
          <motion.span
            className="label"
            initial={{ opacity: 0 }}
            animate={introDone ? { opacity: 1 } : undefined}
            transition={{ delay: 1.1, duration: 1 }}
          >
            {role}
          </motion.span>
          <motion.span
            className="label hidden items-center justify-center gap-3 md:flex"
            initial={{ opacity: 0 }}
            animate={introDone ? { opacity: 1 } : undefined}
            transition={{ delay: 1.3, duration: 1 }}
          >
            Role para revelar
            <span className="relative h-px w-10 overflow-hidden bg-line">
              <motion.span
                className="absolute inset-y-0 left-0 w-1/2 bg-current"
                animate={{ x: ["-100%", "200%"] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              />
            </span>
          </motion.span>
          <motion.span
            className="label text-right"
            initial={{ opacity: 0 }}
            animate={introDone ? { opacity: 1 } : undefined}
            transition={{ delay: 1.1, duration: 1 }}
          >
            {location}
          </motion.span>
        </motion.div>
      </div>
    </section>
  );
}
