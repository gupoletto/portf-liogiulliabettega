"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

/** Atalho visível apenas para quem está logado no painel (o painel valida a sessão). */
export function AdminPill() {
  const isAdmin = useSyncExternalStore(
    () => () => {},
    () => document.cookie.split("; ").includes("gb_admin=1"),
    () => false,
  );
  if (!isAdmin) return null;

  return (
    <Link
      href="/admin"
      prefetch={false}
      className="label fixed bottom-[calc(1rem+var(--safe-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-[70] flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-paper shadow-lg ring-1 ring-white/10 transition-transform hover:-translate-y-0.5"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-safelight" />
      Editar site
    </Link>
  );
}
