"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import "lenis/dist/lenis.css";
import { useIntroDone } from "./intro-store";

export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.085,
        wheelMultiplier: 0.95,
        anchors: { offset: 0 },
        respectReducedMotion: true,
        stopInertiaOnNavigate: true,
      }}
    >
      <MotionConfig reducedMotion="user">
        <RouteEffects />
        {children}
      </MotionConfig>
    </ReactLenis>
  );
}

const TONE_COLORS = { light: "#eeebe5", dark: "#121110" } as const;

/** Aplica o tom (claro/escuro) à página e, depois da abertura, à barra do navegador no celular. */
function applyTone(tone: string, tintBrowser: boolean) {
  document.documentElement.dataset.tone = tone;
  if (!tintBrowser) return;
  const meta = document.querySelector<HTMLMetaElement>("meta[name=\"theme-color\"]");
  meta?.setAttribute("content", tone === "dark" ? TONE_COLORS.dark : TONE_COLORS.light);
}

/** A cada navegação: volta ao topo (ou à âncora) e reavalia o tom das seções. */
function RouteEffects() {
  const pathname = usePathname();
  const lenis = useLenis();
  const introDone = useIntroDone();

  useEffect(() => {
    if (!lenis) return;
    const hash = window.location.hash.slice(1);
    const target = hash ? document.getElementById(decodeURIComponent(hash)) : null;
    if (target instanceof HTMLElement) {
      requestAnimationFrame(() => lenis.scrollTo(target, { immediate: true }));
    } else {
      lenis.scrollTo(0, { immediate: true });
    }
  }, [pathname, lenis]);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-tone]"));
    if (!sections.length) {
      applyTone("light", introDone);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) applyTone((entry.target as HTMLElement).dataset.tone ?? "light", introDone);
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => {
      observer.disconnect();
      document.documentElement.dataset.tone = "light";
    };
  }, [pathname, introDone]);

  return null;
}
