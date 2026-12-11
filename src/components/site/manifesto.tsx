"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { richParts } from "@/lib/utils";
import { ScrollWord } from "./motion";
import { DESKTOP_QUERY, useMediaQuery } from "./portal";

/** Frase-manifesto que acende palavra por palavra conforme o scroll. */
export function Manifesto({ text, author, note }: { text: string; author: string; note: string }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const lineScale = useTransform(scrollYProgress, [0.1, 0.85], [0, 1]);
  // desfoque por palavra pesa no celular: lá as palavras só acendem
  const desktop = useMediaQuery(DESKTOP_QUERY);

  const words = richParts(text).flatMap((part) =>
    part.text
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => ({ text: w, italic: part.italic })),
  );
  const start = 0.08;
  const end = 0.78;
  const step = (end - start) / Math.max(words.length, 1);

  return (
    <section ref={ref} data-tone="dark" className="surface-dark relative h-[150svh] md:h-[190svh]" aria-label="Manifesto">
      <div className="sticky top-0 flex h-svh flex-col justify-center px-[var(--gutter)]">
        <p className="label mb-10 text-fg-muted">( Manifesto )</p>
        <blockquote>
          <p className="max-w-[16ch] font-serif text-[clamp(2.38rem,6.8vw,7.65rem)] leading-[0.92] tracking-[-0.015em]">
            {words.map((word, i) => (
              <span key={i}>
                <ScrollWord
                  progress={scrollYProgress}
                  range={[start + i * step, start + (i + 1) * step]}
                  italic={word.italic}
                  blur={desktop}
                >
                  {word.text}
                </ScrollWord>{" "}
              </span>
            ))}
          </p>
          {author && (
            <footer className="mt-10 flex items-center gap-4">
              <span className="relative block h-px w-24 overflow-hidden bg-line">
                <motion.span className="absolute inset-0 origin-left bg-safelight" style={{ scaleX: lineScale }} />
              </span>
              <cite className="font-serif text-xl not-italic">{author}</cite>
            </footer>
          )}
        </blockquote>
        {note && (
          <p className="label absolute bottom-[calc(1.5rem+var(--safe-bottom))] left-[var(--gutter)] right-[var(--gutter)] text-fg-muted">
            {note}
          </p>
        )}
      </div>
    </section>
  );
}
