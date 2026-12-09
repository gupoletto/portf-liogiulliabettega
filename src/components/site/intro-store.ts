"use client";

import { useSyncExternalStore } from "react";

/** Estado global mínimo: a animação de abertura (preloader) já terminou? */
let introDone = false;
const listeners = new Set<() => void>();

export function markIntroDone() {
  if (introDone) return;
  introDone = true;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIntroDone() {
  return useSyncExternalStore(
    subscribe,
    () => introDone,
    () => false,
  );
}
