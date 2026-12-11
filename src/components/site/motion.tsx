"use client";

import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef, useSyncExternalStore, type ElementType, type ReactNode } from "react";
import type { Media } from "@/lib/content/schema";
import { cn, plain, richParts } from "@/lib/utils";
import { MediaView } from "./media";

export const EXPO = [0.16, 1, 0.3, 1] as const;
export const QUART = [0.76, 0, 0.24, 1] as const;

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduce(onChange: () => void) {
  const query = window.matchMedia(REDUCE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * "Reduzir movimento" do sistema (no Windows: "Mostrar animações" desligado), seguro na
 * hidratação: ela usa o mesmo valor do servidor (`false`), e só depois passa a valer a
 * preferência do sistema.
 *
 * Importante: com essa preferência, NÃO use `initial={false}`. O HTML do servidor já
 * vem com o estado escondido, e com `initial={false}` o motion bloqueia a animação de
 * entrada: o texto fica escondido para sempre (foi o que aconteceu no computador da
 * Giullia). Mantenha o mesmo `initial` e use `transition={INSTANT}`.
 */
export const INSTANT = { duration: 0 } as const;

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduce,
    () => window.matchMedia(REDUCE_QUERY).matches,
    () => false,
  );
}

/** Texto com trechos em *itálico* renderizados na fonte serifada itálica. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {richParts(text).map((part, i) =>
        part.italic ? (
          <em key={i} className="font-serif italic">
            {part.text}
          </em>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

type RevealTextProps = {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  stagger?: number;
  /** Se definido, anima quando `true` em vez de quando entra na tela. */
  play?: boolean;
};

/** Palavras que sobem de dentro de uma máscara, uma após a outra. */
export function RevealText({ text, as: Tag = "span", className, delay = 0, stagger = 0.06, play }: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const reduce = useReducedMotion();
  const visible = play ?? inView;

  const words = richParts(text).flatMap((part) =>
    part.text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((w) => ({ text: w, italic: part.italic })),
  );

  let index = 0;
  return (
    <Tag ref={ref} className={className} aria-label={plain(text)}>
      {words.map((word, i) => {
        if (/^\s+$/.test(word.text)) return <span key={i}> </span>;
        const order = index++;
        return (
          <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-top">
            <motion.span
              className={cn("inline-block will-change-transform", word.italic && "font-serif italic")}
              initial={{ y: "115%", rotate: 4 }}
              animate={visible ? { y: "0%", rotate: 0 } : undefined}
              transition={reduce ? INSTANT : { duration: 1.15, ease: EXPO, delay: delay + order * stagger }}
            >
              {word.text}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}

/** Surge suavemente ao entrar na tela. */
export function FadeIn({
  children,
  className,
  delay = 0,
  y = 24,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "p" | "li" | "dl" | "span";
}) {
  const reduce = useReducedMotion();
  const MotionTag = motion[Tag];
  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={reduce ? INSTANT : { duration: 1, ease: EXPO, delay }}
    >
      {children}
    </MotionTag>
  );
}

/** Revela o conteúdo como uma cortina subindo. */
export function ClipReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={reduce ? INSTANT : { duration: 1.4, ease: QUART, delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Mídia que desliza dentro da própria moldura durante o scroll (parallax).
 * O elemento pai define o tamanho; `amount` é o deslocamento em % da moldura.
 */
export function ParallaxMedia({
  media,
  sizes,
  amount = 9,
  className,
  preload,
}: {
  media: Media;
  sizes: string;
  amount?: number;
  className?: string;
  preload?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const shift = (amount / (100 + amount * 2)) * 100;
  const y = useTransform(scrollYProgress, [0, 1], [`-${shift}%`, `${shift}%`]);

  return (
    <div ref={ref} className={cn("absolute inset-0 overflow-hidden", className)}>
      <motion.div
        className="absolute inset-x-0 will-change-transform"
        style={{ top: `-${amount}%`, bottom: `-${amount}%`, y: reduce ? 0 : y }}
      >
        <MediaView media={media} sizes={sizes} preload={preload} />
      </motion.div>
    </div>
  );
}

/** Puxa o elemento levemente em direção ao cursor. */
export function Magnetic({
  children,
  className,
  strength = 0.3,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(0, { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 18, mass: 0.4 });

  return (
    <motion.span
      ref={ref}
      className={cn("inline-block", className)}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/** Opacidade de uma palavra conforme o progresso do scroll. */
export function ScrollWord({
  progress,
  range,
  italic,
  blur = true,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number];
  italic?: boolean;
  blur?: boolean;
  children: string;
}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const filter = useTransform(progress, range, ["blur(6px)", "blur(0px)"]);
  return (
    <motion.span
      className={cn("inline-block", italic && "font-serif italic")}
      style={blur ? { opacity, filter } : { opacity }}
    >
      {children}
    </motion.span>
  );
}
