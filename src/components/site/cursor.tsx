"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

const INTERACTIVE = "a, button, [role='button'], summary, label";

/**
 * Cursor personalizado: um ponto que inverte as cores do que está embaixo,
 * cresce sobre links e mostra um rótulo sobre elementos com `data-cursor`.
 */
const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function subscribeQuery(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function Cursor() {
  const pathname = usePathname();
  const enabled = useSyncExternalStore(
    subscribeQuery,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  const [visible, setVisible] = useState(false);
  // o alvo sob o cursor vale só para a página em que foi detectado
  const [target, setTarget] = useState<{ path: string; label: string | null; hovering: boolean }>({
    path: "",
    label: null,
    hovering: false,
  });
  const [pressed, setPressed] = useState(false);
  const label = target.path === pathname ? target.label : null;
  const hovering = target.path === pathname && target.hovering;

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 900, damping: 60, mass: 0.35 });
  const sy = useSpring(y, { stiffness: 900, damping: 60, mass: 0.35 });
  const lx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.6 });
  const ly = useSpring(y, { stiffness: 260, damping: 28, mass: 0.6 });

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("has-cursor");

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
    };
    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const labelled = target?.closest<HTMLElement>("[data-cursor]");
      setTarget({
        path: window.location.pathname,
        label: labelled?.dataset.cursor || null,
        hovering: Boolean(target?.closest(INTERACTIVE)),
      });
    };
    const onLeave = () => setVisible(false);
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver);
    root.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const dotScale = label ? 0 : hovering ? 4.2 : 1;

  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[100] mix-blend-difference"
        style={{ x: sx, y: sy }}
      >
        <motion.div
          className="-ml-[5px] -mt-[5px] h-[10px] w-[10px] rounded-full bg-white"
          animate={{ scale: visible ? dotScale * (pressed ? 0.7 : 1) : 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 26 }}
        />
      </motion.div>

      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[100]" style={{ x: lx, y: ly }}>
        <AnimatePresence>
          {label && visible && (
            <motion.div
              key="label"
              className="-ml-12 -mt-12 flex h-24 w-24 items-center justify-center rounded-full bg-safelight text-center text-white"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: pressed ? 0.88 : 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
            >
              <motion.span
                key={label}
                className="label px-2 leading-tight"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {label}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
