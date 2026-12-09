"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Media } from "@/lib/content/schema";
import { pad } from "@/lib/utils";
import { EXPO, QUART } from "./motion";
import { Portal } from "./portal";

type Item = Media & { caption?: string };

/** Visualizador em tela cheia com teclado, gesto de arrastar e contador. */
export function Lightbox({
  items,
  index,
  onClose,
  onChange,
}: {
  items: Item[];
  index: number | null;
  onClose: () => void;
  onChange: (index: number) => void;
}) {
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [direction, setDirection] = useState(1);
  const open = index !== null;

  const go = useCallback(
    (delta: number) => {
      if (index === null) return;
      setDirection(delta);
      onChange((index + delta + items.length) % items.length);
    },
    [index, items.length, onChange],
  );

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    lenis?.stop();
    // foco para teclado/leitor de tela, sem o contorno aparecer em toque/clique
    closeRef.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      previous?.focus?.();
    };
  }, [open, lenis, onClose, go]);

  const item = index !== null ? items[index] : null;

  return (
    <Portal>
      <AnimatePresence>
        {item && index !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Visualizador de imagens"
            className="fixed inset-0 z-[90] bg-ink text-paper"
            initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.9, ease: QUART }}
          >
            <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-[var(--gutter)] pb-2 pt-[max(0.75rem,var(--safe-top))] md:py-5">
              <span className="label tabular-nums">
                {pad(index + 1)} / {pad(items.length)}
              </span>
              <button ref={closeRef} type="button" onClick={onClose} className="label link-line -mr-3 px-3 py-3.5">
                Fechar ✕
              </button>
            </div>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Anterior"
                  onClick={() => go(-1)}
                  className="label absolute bottom-[calc(0.5rem+var(--safe-bottom))] left-[calc(var(--gutter)-0.75rem)] z-20 link-line px-3 py-3.5 md:bottom-auto md:top-1/2"
                >
                  ← Anterior
                </button>
                <button
                  type="button"
                  aria-label="Próxima"
                  onClick={() => go(1)}
                  className="label absolute bottom-[calc(0.5rem+var(--safe-bottom))] right-[calc(var(--gutter)-0.75rem)] z-20 link-line px-3 py-3.5 md:bottom-auto md:top-1/2"
                >
                  Próxima →
                </button>
              </>
            )}

            <AnimatePresence initial={false} mode="popLayout">
              <motion.figure
                key={item.id + index}
                className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-[var(--gutter)] pb-[calc(4.5rem+var(--safe-bottom))] pt-[calc(4.5rem+var(--safe-top))] md:px-[12vw] md:py-20"
                data-cursor={items.length > 1 && item.type !== "video" ? "Arraste" : undefined}
                initial={{ opacity: 0, x: `${direction * 12}%` }}
                animate={{ opacity: 1, x: "0%" }}
                exit={{ opacity: 0, x: `${direction * -12}%` }}
                transition={{ duration: 0.7, ease: EXPO }}
                // arrastar para os lados troca a foto; para cima ou para baixo fecha (gesto comum no celular)
                drag={item.type !== "video"}
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                dragElastic={0.5}
                onDragEnd={(_, info) => {
                  const { x, y } = info.offset;
                  if (Math.abs(y) > 90 && Math.abs(y) > Math.abs(x)) onClose();
                  else if (items.length > 1 && x < -70) go(1);
                  else if (items.length > 1 && x > 70) go(-1);
                }}
                onTap={(event, info) => {
                  if (items.length < 2 || item.type === "video") return;
                  if ((event.target as Element).closest("button")) return;
                  go(info.point.x < window.innerWidth / 3 ? -1 : 1);
                }}
              >
                {item.type === "video" ? (
                  <video
                    src={item.url}
                    poster={item.poster}
                    controls
                    autoPlay
                    playsInline
                    className="relative z-20 max-h-full max-w-full"
                  />
                ) : (
                  <Image
                    src={item.url}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    sizes="92vw"
                    quality={85}
                    draggable={false}
                    className="h-auto max-h-full w-auto max-w-full select-none object-contain"
                    style={{ aspectRatio: `${item.width} / ${item.height}` }}
                  />
                )}
                {(item.caption || item.alt) && (
                  <figcaption className="label max-w-xl text-center text-paper/60">{item.caption || item.alt}</figcaption>
                )}
              </motion.figure>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
