"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import "lenis/dist/lenis.css";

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

/** A cada navegação: volta ao topo (ou à âncora) e reavalia o tom das seções. */
function RouteEffects() {
  const pathname = usePathname();
  const lenis = useLenis();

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
    const root = document.documentElement;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-tone]"));
    if (!sections.length) {
      root.dataset.tone = "light";
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            root.dataset.tone = (entry.target as HTMLElement).dataset.tone ?? "light";
          }
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => {
      observer.disconnect();
      root.dataset.tone = "light";
    };
  }, [pathname]);

  return null;
}
