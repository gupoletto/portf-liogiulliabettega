"use client";

import { animate, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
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
  /** banner/logo preto do topo; o fundo da abertura usa o mesmo preto */
  banner: Media | null;
  /** frase grande ao redor da foto; cada linha é uma linha, e a última fica depois da foto */
  headline: string;
};

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** O rótulo "Frame 01 / 01" fica 38px acima da foto (14px da moldura + 24px do rótulo). */
const LABEL_ABOVE = 38;

type Measure = { w: number; h: number; bannerBottom: number; bottomTop: number };

/**
 * Posição e tamanho da foto: o espaço entre o banner e o rótulo "Frame" é igual ao
 * espaço entre a foto e o rodapé da abertura ("Role para revelar").
 */
function heroLayout({ w, bannerBottom, bottomTop }: Measure) {
  const mobile = w < 768;
  // no celular, cada espaço precisa caber uma parte da frase
  const minGap = mobile ? 96 : 32;
  let fw = mobile ? w * 0.56 : Math.min(w * 0.26, 440);
  let fh = fw * 1.3;
  const room = bottomTop - bannerBottom - LABEL_ABOVE - 2 * minGap;
  if (fh > room) {
    fh = Math.max(140, room);
    fw = fh / 1.3;
  }
  const gap = (bottomTop - bannerBottom - LABEL_ABOVE - fh) / 2;
  return { fw, fh, top: bannerBottom + gap + LABEL_ABOVE, gap };
}

/** Divide a frase: as linhas antes da foto e a última depois (sem quebras, ~1/3 das palavras vai antes). */
function splitHeadline(text: string): { before: string[]; after: string } {
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length >= 2) return { before: lines.slice(0, -1), after: lines[lines.length - 1] };
  const words = text.trim().split(/\s+/).filter(Boolean);
  const cut = Math.max(1, Math.round(words.length * 0.35));
  return { before: [words.slice(0, cut).join(" ")], after: words.slice(cut).join(" ") };
}

/**
 * Abertura sobre o mesmo preto do banner: o banner no topo, a frase ao redor e um visor
 * de câmera com as fotos se alternando. Ao rolar, o visor se abre até a tela inteira.
 */
export function Hero({ name, role, location, caption, images, banner, headline }: Props) {
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const introDone = useIntroDone();
  const [current, setCurrent] = useState(0);
  const [measure, setMeasure] = useState<Measure>({ w: 1440, h: 900, bannerBottom: 207, bottomTop: 863 });

  // Mede o palco (100svh), o banner e o rodapé. Medir o palco, e não a janela,
  // evita saltos quando a barra do navegador do celular encolhe.
  const vw = useMotionValue(measure.w);
  const vh = useMotionValue(measure.h);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const b = bannerRef.current;
      const r = bottomRef.current;
      const next = {
        w: stage.clientWidth,
        h: stage.clientHeight,
        bannerBottom: b ? b.offsetTop + b.offsetHeight : 56,
        bottomTop: r ? r.offsetTop : stage.clientHeight - 40,
      };
      setMeasure(next);
      vw.set(next.w);
      vh.set(next.h);
    };
    const observer = new ResizeObserver(update);
    [stage, bannerRef.current, bottomRef.current].forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [vw, vh]);

  const layout = heroLayout(measure);
  const mobile = measure.w < 768;
  const frameBottom = layout.top + layout.fh;

  // valores da foto como motion values, para o visor abrir a partir da posição calculada
  const fw = useMotionValue(layout.fw);
  const fh = useMotionValue(layout.fh);
  const center = useMotionValue(((layout.top + layout.fh / 2) / measure.h) * 100);
  useEffect(() => {
    fw.set(layout.fw);
    fh.set(layout.fh);
    center.set(((layout.top + layout.fh / 2) / measure.h) * 100);
  }, [layout.fw, layout.fh, layout.top, measure.h, fw, fh, center]);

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

  // O visor cresce do tamanho da moldura até a tela inteira; antes da entrada é só uma linha.
  const boxW = useTransform([open, fw, vw], ([o, f, w]: number[]) => f + (w - f) * ease(o));
  const boxH = useTransform([open, enter, fh, vh], ([o, e, f, h]: number[]) =>
    Math.max(1, (f + (h - f) * ease(o)) * e),
  );
  const frameTop = useTransform([open, center], ([o, c]: number[]) => `${c + (50 - c) * ease(o)}%`);
  const radius = useTransform(open, (o) => 4 * (1 - ease(o)));
  const imageScale = useTransform(open, [0, 1], [1.12, 1]);
  const bannerOpacity = useTransform(open, [0, 0.22], [1, 0]);
  const bannerY = useTransform(open, [0, 0.3], [0, -40]);
  // a frase se afasta da foto e some enquanto o visor abre
  const phraseOpacity = useTransform(open, [0, 0.45], [1, 0]);
  const beforeX = useTransform(open, (t) => `${-30 * t}vw`);
  const afterX = useTransform(open, (t) => `${30 * t}vw`);
  const beforeY = useTransform(open, (t) => `${-12 * t}svh`);
  const afterY = useTransform(open, (t) => `${12 * t}svh`);
  const chromeOpacity = useTransform(open, [0, 0.12], [1, 0]);
  const captionOpacity = useTransform(open, [0.75, 1], [0, 1]);
  const captionY = useTransform(open, [0.75, 1], [40, 0]);
  const shade = useTransform(open, [0.6, 1], [0, 0.45]);

  const active = images[current];
  const { before, after } = splitHeadline(headline);
  const phraseClass = "font-serif text-[clamp(1.75rem,4.2vw,4.6rem)] leading-[1.02] tracking-[-0.01em] text-paper";
  // as duas partes da frase ficam à mesma distância da foto
  const phraseGap = Math.round(Math.max(34, measure.w * 0.026));
  const sideWidth = (measure.w - layout.fw) / 2 - phraseGap - Math.min(Math.max(16, measure.w * 0.032), 48);

  return (
    <section
      id="topo"
      ref={ref}
      data-tone="dark"
      className={reduce ? "relative h-svh" : "relative h-[200svh] md:h-[235svh]"}
    >
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden bg-ink text-paper">
        {/* Banner (mesmo preto do fundo; o "lighten" esconde qualquer diferença de compressão) */}
        {banner && (
          <motion.div
            ref={bannerRef}
            className="pointer-events-none absolute left-1/2 top-[max(4.5rem,calc(var(--safe-top)+3.5rem))] z-30 w-[min(76vw,360px)] -translate-x-1/2 md:top-[9svh] md:w-[min(27vw,420px)]"
            style={{ opacity: bannerOpacity, y: bannerY }}
          >
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={introDone ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 1.4, ease: EXPO, delay: 0.2 }}
            >
              <Image
                src={banner.url}
                alt={banner.alt || name}
                width={banner.width}
                height={banner.height}
                sizes="(max-width: 768px) 76vw, 420px"
                quality={85}
                preload
                className="h-auto w-full mix-blend-lighten"
              />
            </motion.div>
          </motion.div>
        )}

        {/* Visor com as fotos */}
        <motion.div
          className="absolute left-1/2 z-10 overflow-hidden bg-ink"
          style={{ top: frameTop, width: boxW, height: boxH, borderRadius: radius, x: "-50%", y: "-50%" }}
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
                  <MediaView
                    media={media}
                    sizes="100vw"
                    preload={i === 0}
                    eager
                    quality={85}
                    className="[&_img]:object-[50%_32%]"
                  />
                </motion.div>
              </motion.div>
            ))}
          </motion.div>
          <motion.div
            className="absolute inset-0 z-10 bg-gradient-to-t from-black to-transparent"
            style={{ opacity: shade }}
          />
          <motion.p
            className="absolute bottom-[calc(var(--gutter)+var(--safe-bottom))] left-[var(--gutter)] z-20 max-w-[18ch] font-serif text-[clamp(1.7rem,3.9vw,3.8rem)] leading-[0.95] text-paper"
            style={{ opacity: captionOpacity, y: captionY }}
          >
            {caption}
          </motion.p>
        </motion.div>

        {/* Marcas de visor e legenda da foto atual */}
        {images.length > 0 && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-1/2 z-20 text-paper"
            style={{
              top: frameTop,
              width: layout.fw + 28,
              height: layout.fh + 28,
              x: "-50%",
              y: "-50%",
              opacity: chromeOpacity,
            }}
          >
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={introDone ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 1.2, ease: EXPO, delay: 0.9 }}
            >
              {(
                [
                  "left-0 top-0 border-l border-t",
                  "right-0 top-0 border-r border-t",
                  "left-0 bottom-0 border-l border-b",
                  "right-0 bottom-0 border-r border-b",
                ] as const
              ).map((pos) => (
                <span key={pos} className={`absolute h-4 w-4 border-current ${pos}`} />
              ))}
              <span className="label absolute -top-6 left-0 flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-safelight" />
                Frame {pad(current + 1)} / {pad(images.length)}
              </span>
              <span className="label absolute -bottom-6 right-0 max-w-full truncate text-right text-paper/55">
                {active?.alt}
              </span>
            </motion.div>
          </motion.div>
        )}

        {/* Frase grande ao redor da foto, em bege (o tom do fundo antigo) */}
        {headline && (
          <>
            <motion.div
              className={
                mobile
                  ? "pointer-events-none absolute z-30 w-max max-w-[calc(100%-2*var(--gutter))] text-right"
                  : "pointer-events-none absolute z-30 w-max text-right"
              }
              style={
                mobile
                  ? // logo acima da foto, alinhada à borda direita dela
                    {
                      right: (measure.w - layout.fw) / 2,
                      bottom: measure.h - (layout.top - LABEL_ABOVE) + 10,
                      y: beforeY,
                      opacity: phraseOpacity,
                    }
                  : {
                      right: measure.w / 2 + layout.fw / 2 + phraseGap,
                      top: layout.top + layout.fh * 0.04,
                      maxWidth: sideWidth,
                      x: beforeX,
                      opacity: phraseOpacity,
                    }
              }
            >
              <h1 aria-label={before.join(" ")}>
                {before.map((line, i) => (
                  <RevealText
                    key={i}
                    as="span"
                    text={line}
                    play={introDone}
                    delay={i * 0.12}
                    stagger={0.07}
                    className={`block ${phraseClass}`}
                  />
                ))}
              </h1>
            </motion.div>
            {after && (
              <motion.div
                className={
                  mobile
                    ? "pointer-events-none absolute left-1/2 z-30 w-max max-w-[calc(100%-2*var(--gutter))] -translate-x-1/2 -translate-y-1/2 text-center"
                    : "pointer-events-none absolute z-30 text-left"
                }
                style={
                  mobile
                    ? // centralizada no espaço entre a foto e o rodapé
                      { top: (frameBottom + 30 + measure.bottomTop) / 2, y: afterY, opacity: phraseOpacity }
                    : {
                        left: measure.w / 2 + layout.fw / 2 + phraseGap,
                        bottom: measure.h - frameBottom + layout.fh * 0.04,
                        width: sideWidth,
                        x: afterX,
                        opacity: phraseOpacity,
                      }
                }
              >
                <RevealText
                  as="p"
                  text={after}
                  play={introDone}
                  delay={0.3}
                  stagger={0.07}
                  className={`text-balance ${phraseClass}`}
                />
              </motion.div>
            )}
          </>
        )}

        {/* Rodapé da abertura */}
        <motion.div
          ref={bottomRef}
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
            <span className="relative h-px w-10 overflow-hidden bg-paper/20">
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
