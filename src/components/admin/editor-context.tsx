"use client";

import { createContext, use } from "react";
import type { SiteContent } from "@/lib/content/schema";

type ObjectSection = "identity" | "hero" | "manifesto" | "work" | "archive" | "about" | "contact" | "seo";

export type ToastKind = "success" | "error" | "info";

export type EditorContextValue = {
  content: SiteContent;
  update: (updater: (content: SiteContent) => SiteContent) => void;
  patch: <K extends ObjectSection>(section: K, value: Partial<SiteContent[K]>) => void;
  toast: (message: string, kind?: ToastKind) => void;
  storageReady: boolean;
};

export const EditorContext = createContext<EditorContextValue | null>(null);

export function useEditor() {
  const ctx = use(EditorContext);
  if (!ctx) throw new Error("useEditor precisa estar dentro do editor");
  return ctx;
}
