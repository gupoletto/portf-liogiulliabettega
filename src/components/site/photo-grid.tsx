"use client";

import { motion, useMotionValue } from "motion/react";
import { useLenis } from "lenis/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { saveArchiveOrderAction } from "@/app/admin/actions";
import type { Media } from "@/lib/content/schema";
import { cn, pad } from "@/lib/utils";
import { Lightbox } from "./lightbox";
import { MediaView } from "./media";
import { EXPO, FadeIn, INSTANT, RevealText, useReducedMotion } from "./motion";
import { Portal } from "./portal";

/** Tempo segurando a foto até ela "descolar" para ser arrastada. */
const HOLD_MS = 380;
/** Se o dedo/mouse andar mais que isso antes do tempo, é rolagem ou clique — não arraste. */
const MOVE_TOLERANCE = 10;
/** Perto das bordas da tela, a página rola sozinha durante o arraste. */
const EDGE = 90;

/** O atalho de arrastar só aparece para quem está logado no painel (o servidor confere a sessão ao salvar). */
function useCanArrange() {
  return useSyncExternalStore(
    () => () => {},
    () => document.cookie.split("; ").includes("gb_admin=1"),
    () => false,
  );
}

type Gesture = {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  timer: number | null;
  dragging: boolean;
  offsetX: number;
  offsetY: number;
  startOrder: Media[];
};

/**
 * Fotos em grade: todas as células do mesmo tamanho, na ordem definida no painel.
 * Cada foto aparece inteira (sem cortes), centralizada na sua célula.
 * A admin pode segurar uma foto e arrastá-la para outra posição; a ordem é salva sozinha.
 */
export function PhotoGrid({ title, intro, images }: { title: string; intro: string; images: Media[] }) {
  const reduce = useReducedMotion();
  const lenis = useLenis();
  const canArrange = useCanArrange();
  const [open, setOpen] = useState<number | null>(null);

  // ordem exibida; volta a seguir o servidor quando o conteúdo salvo muda
  const serverKey = images.map((m) => m.id).join("|");
  const [syncedKey, setSyncedKey] = useState(serverKey);
  const [order, setOrder] = useState(images);
  if (serverKey !== syncedKey) {
    setSyncedKey(serverKey);
    setOrder(images);
  }
  const orderRef = useRef(order);
  useEffect(() => {
    orderRef.current = order;
  }, [order]);

  const [dragId, setDragId] = useState<string | null>(null);
  const [ghostSize, setGhostSize] = useState({ w: 0, h: 0 });
  const ghostX = useMotionValue(0);
  const ghostY = useMotionValue(0);
  const [error, setError] = useState<string | null>(null);
  const [, startSaving] = useTransition();
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);

  /** Move a foto arrastada para a posição da foto que está sob o dedo/mouse. */
  const hitTest = useCallback((x: number, y: number) => {
    const g = gesture.current;
    if (!g?.dragging) return;
    const over = document
      .elementsFromPoint(x, y)
      .find((el): el is HTMLElement => el instanceof HTMLElement && Boolean(el.dataset.photoId));
    const overId = over?.dataset.photoId;
    if (!overId || overId === g.id) return;
    setOrder((prev) => {
      const from = prev.findIndex((m) => m.id === g.id);
      const to = prev.findIndex((m) => m.id === overId);
      if (from < 0 || to < 0 || from === to) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }, []);

  const save = useCallback((next: Media[], previous: Media[]) => {
    startSaving(async () => {
      const result = await saveArchiveOrderAction(next.map((m) => m.id));
      if (!result.ok) {
        setOrder(previous);
        setError(result.error);
        window.setTimeout(() => setError(null), 6000);
      }
    });
  }, []);

  // acompanha o gesto pela janela inteira (o dedo pode sair da foto)
  useEffect(() => {
    if (!canArrange) return;

    const cancelPress = () => {
      const g = gesture.current;
      if (g?.timer) window.clearTimeout(g.timer);
      if (g && !g.dragging) gesture.current = null;
    };
    const onMove = (e: PointerEvent) => {
      const g = gesture.current;
      if (!g || e.pointerId !== g.pointerId) return;
      g.x = e.clientX;
      g.y = e.clientY;
      if (!g.dragging) {
        if (Math.hypot(g.x - g.startX, g.y - g.startY) > MOVE_TOLERANCE) cancelPress();
        return;
      }
      ghostX.set(g.x - g.offsetX);
      ghostY.set(g.y - g.offsetY);
      hitTest(g.x, g.y);
    };
    const onEnd = (e: PointerEvent) => {
      const g = gesture.current;
      if (!g || e.pointerId !== g.pointerId) return;
      if (g.timer) window.clearTimeout(g.timer);
      gesture.current = null;
      if (!g.dragging) return;
      setDragId(null);
      const final = orderRef.current;
      if (final.some((m, i) => m.id !== g.startOrder[i]?.id)) save(final, g.startOrder);
    };
    // durante o arraste no celular, o dedo move a foto em vez de rolar a página
    const onTouchMove = (e: TouchEvent) => {
      if (gesture.current?.dragging) e.preventDefault();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      document.removeEventListener("touchmove", onTouchMove);
    };
  }, [canArrange, ghostX, ghostY, hitTest, save]);

  // perto das bordas, a página rola sozinha para levar a foto mais longe
  useEffect(() => {
    if (!dragId) return;
    let frame = 0;
    const tick = () => {
      const g = gesture.current;
      if (g?.dragging) {
        const h = window.innerHeight;
        const speed = g.y < EDGE ? -(EDGE - g.y) / 3 : g.y > h - EDGE ? (g.y - (h - EDGE)) / 3 : 0;
        if (speed) {
          if (lenis) lenis.scrollTo(lenis.scroll + speed, { immediate: true, force: true });
          else window.scrollBy(0, speed);
          hitTest(g.x, g.y);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [dragId, lenis, hitTest]);

  const startPress = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    suppressClick.current = false;
    if (!canArrange || (e.pointerType === "mouse" && e.button !== 0)) return;
    const el = e.currentTarget;
    const g: Gesture = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      timer: null,
      dragging: false,
      offsetX: 0,
      offsetY: 0,
      startOrder: orderRef.current,
    };
    g.timer = window.setTimeout(() => {
      if (gesture.current !== g) return;
      const r = el.getBoundingClientRect();
      g.dragging = true;
      g.offsetX = g.x - r.left;
      g.offsetY = g.y - r.top;
      setGhostSize({ w: r.width, h: r.height });
      ghostX.set(r.left);
      ghostY.set(r.top);
      setDragId(id);
      suppressClick.current = true;
      navigator.vibrate?.(12);
    }, HOLD_MS);
    gesture.current = g;
  };

  const dragged = dragId ? order.find((m) => m.id === dragId) : null;

  return (
    <section id="arquivo" data-tone="dark" className="relative px-[var(--gutter)] py-[12vh] md:py-[18vh]">
      <header className="mb-[6vh] flex items-end justify-between gap-6">
        <div>
          <p className="label mb-4 text-fg-muted">( {pad(order.length)} fotos )</p>
          <RevealText
            as="h2"
            text={title}
            className="font-serif text-[clamp(2.72rem,6.8vw,6.8rem)] leading-[0.85] tracking-[-0.02em]"
          />
        </div>
        {intro && (
          <FadeIn as="p" className="hidden max-w-xs text-sm leading-relaxed text-fg-muted md:block">
            {intro}
          </FadeIn>
        )}
      </header>
      {intro && <p className="mb-8 max-w-md text-[0.95rem] leading-relaxed text-fg-muted md:hidden">{intro}</p>}

      <ul
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-4"
        onContextMenu={canArrange ? (e) => e.preventDefault() : undefined}
      >
        {order.map((media, i) => (
          <motion.li
            key={media.id}
            data-photo-id={media.id}
            layout="position"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -5% 0px" }}
            transition={
              reduce
                ? { ...INSTANT, layout: INSTANT }
                : { duration: 1, ease: EXPO, delay: (i % 4) * 0.06, layout: { duration: 0.45, ease: EXPO } }
            }
          >
            <button
              type="button"
              onPointerDown={(e) => startPress(e, media.id)}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                setOpen(i);
              }}
              data-cursor="Ampliar"
              aria-label={`Ampliar foto ${i + 1}${media.alt ? `: ${media.alt}` : ""}`}
              className={cn(
                "group relative block aspect-[4/5] w-full overflow-hidden bg-white/[0.03] transition-[opacity,transform] duration-300 active:scale-[0.98]",
                canArrange && "select-none [-webkit-touch-callout:none] [&_img]:pointer-events-none",
                media.id === dragId && "opacity-15",
              )}
            >
              <span className="absolute inset-0 transition-transform duration-[1.2s] ease-expo group-hover:scale-[1.03]">
                <MediaView
                  media={media}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="[&_img]:object-contain"
                />
              </span>
            </button>
          </motion.li>
        ))}
      </ul>

      {/* a foto "descolada" que acompanha o dedo/mouse */}
      <Portal>
        {dragged && (
          <motion.div
            aria-hidden
            className="pointer-events-none fixed left-0 top-0 z-[95] overflow-hidden bg-ink shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
            style={{ x: ghostX, y: ghostY, width: ghostSize.w, height: ghostSize.h }}
            initial={{ scale: 1 }}
            animate={{ scale: 1.05 }}
            transition={{ duration: 0.25, ease: EXPO }}
          >
            <MediaView media={dragged} sizes="25vw" className="[&_img]:object-contain" />
          </motion.div>
        )}
        {error && (
          <p
            role="alert"
            className="fixed bottom-[calc(1.25rem+var(--safe-bottom))] left-1/2 z-[95] -translate-x-1/2 rounded-full bg-paper px-4 py-2 text-sm text-ink shadow-lg"
          >
            {error}
          </p>
        )}
      </Portal>

      <Lightbox items={order} index={open} onClose={() => setOpen(null)} onChange={setOpen} />
    </section>
  );
}
