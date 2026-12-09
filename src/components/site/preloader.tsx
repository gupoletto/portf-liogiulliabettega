"use client";

import { animate, AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import { useEffect, useState } from "react";
import { markIntroDone } from "./intro-store";
import { EXPO, QUART } from "./motion";

/**
 * Abertura: contador de "exposição" de 0 a 100 enquanto o nome aparece,
 * depois a cortina sobe revelando o site. Mais curta em visitas repetidas.
 */
export function Preloader({ name, role }: { name: string; role: string }) {
  const lenis = useLenis();
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<"counting" | "leaving" | "done">("counting");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem("gb-intro") === "1";
      sessionStorage.setItem("gb-intro", "1");
    } catch {}

    const duration = reduce ? 0.2 : seen ? 0.7 : 1.9;
    const counter = animate(0, 100, {
      duration,
      ease: [0.65, 0, 0.35, 1],
      onUpdate: (v) => setCount(Math.round(v)),
    });

    let cancelled = false;
    Promise.all([counter.finished, document.fonts?.ready]).then(() => {
      if (cancelled) return;
      setPhase("leaving");
      markIntroDone();
    });
    return () => {
      cancelled = true;
      counter.stop();
    };
  }, []);

  useEffect(() => {
    if (!lenis) return;
    if (phase === "counting") lenis.stop();
    else lenis.start();
  }, [lenis, phase]);

  const letters = Array.from(name);

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="preloader"
          role="status"
          aria-label="Carregando"
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-ink px-[var(--gutter)] pb-[calc(var(--gutter)+var(--safe-bottom))] pt-[calc(var(--gutter)+var(--safe-top))] text-paper"
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          animate={phase === "leaving" ? { clipPath: "inset(0% 0% 100% 0%)" } : undefined}
          transition={{ duration: 1.1, ease: QUART, delay: 0.25 }}
          onAnimationComplete={() => phase === "leaving" && setPhase("done")}
        >
          <div className="flex items-start justify-between">
            <span className="label text-paper/60">{role}</span>
            <span className="label flex items-center gap-2 text-paper/60">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-safelight" />
              Revelando
            </span>
          </div>

          <h2 className="overflow-hidden text-center font-serif text-[clamp(3rem,11vw,11rem)] leading-[0.9] tracking-tight">
            {letters.map((char, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: "110%" }}
                animate={{ y: phase === "leaving" ? "-110%" : "0%" }}
                transition={{
                  duration: phase === "leaving" ? 0.7 : 1,
                  ease: EXPO,
                  delay: (phase === "leaving" ? 0 : 0.15) + i * 0.035,
                }}
              >
                {char === " " ? " " : char}
              </motion.span>
            ))}
          </h2>

          <div className="flex items-end justify-between gap-6">
            <div className="h-px flex-1 bg-paper/15">
              <div className="h-px bg-paper origin-left" style={{ transform: `scaleX(${count / 100})` }} />
            </div>
            <span className="font-serif text-[clamp(3rem,9vw,8rem)] leading-[0.8] tabular-nums">
              {String(count).padStart(3, "0")}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
