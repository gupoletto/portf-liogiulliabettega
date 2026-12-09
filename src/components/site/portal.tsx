"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};

export function useIsClient() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/**
 * Renderiza no <body>, fora de ancestrais com `transform`,
 * para que elementos `position: fixed` fiquem presos à janela.
 */
export function Portal({ children }: { children: ReactNode }) {
  const isClient = useIsClient();
  return isClient ? createPortal(children, document.body) : null;
}

/** Acompanha uma media query (ex.: celular x computador). No servidor, devolve `false`. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Computador com mouse: onde valem as interações de scroll mais pesadas. */
export const DESKTOP_QUERY = "(min-width: 768px) and (hover: hover) and (pointer: fine)";
