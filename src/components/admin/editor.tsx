"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { logoutAction, saveContentAction } from "@/app/admin/actions";
import type { SiteContent } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { EditorContext, type EditorContextValue, type ToastKind } from "./editor-context";
import { Button } from "./fields";
import { HistoryPanel, LibraryPanel } from "./library";
import { AboutPanel, ArchivePanel, ContactPanel, HeroPanel, ManifestoPanel, SeoPanel } from "./panels";
import { ProjectsPanel } from "./projects";

const SECTIONS = [
  { id: "abertura", label: "Abertura" },
  { id: "manifesto", label: "Manifesto" },
  { id: "trabalhos", label: "Trabalhos" },
  { id: "arquivo", label: "Arquivo" },
  { id: "sobre", label: "Sobre" },
  { id: "contato", label: "Contato & redes" },
  { id: "seo", label: "Google & links" },
  { id: "biblioteca", label: "Biblioteca" },
  { id: "historico", label: "Histórico" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];
type Toast = { id: number; message: string; kind: ToastKind };

export function Editor({
  initial,
  storageReady,
  usingDefaults,
  loadError,
  initialProject,
}: {
  initial: SiteContent;
  storageReady: boolean;
  usingDefaults: boolean;
  loadError?: string;
  initialProject?: string;
}) {
  const [content, setContent] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [section, setSection] = useState<SectionId>(initialProject ? "trabalhos" : "abertura");
  const [editingProject, setEditingProject] = useState<string | null>(
    initial.projects.find((p) => p.id === initialProject || p.slug === initialProject)?.id ?? null,
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [saving, startSaving] = useTransition();
  const mainRef = useRef<HTMLElement>(null);

  const dirty = useMemo(() => JSON.stringify(content) !== saved, [content, saved]);

  const toast = useCallback((message: string, kind: ToastKind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 4000);
  }, []);

  const ctx = useMemo<EditorContextValue>(
    () => ({
      content,
      storageReady,
      toast,
      update: (updater) => setContent((c) => updater(c)),
      patch: (key, value) => setContent((c) => ({ ...c, [key]: { ...c[key], ...value } })),
    }),
    [content, storageReady, toast],
  );

  // se o conteúdo salvo não carregou, salvar sobrescreveria tudo com o conteúdo inicial
  const blocked = Boolean(loadError) || !storageReady;

  const save = useCallback(() => {
    if (!dirty || saving || blocked) return;
    startSaving(async () => {
      const result = await saveContentAction(content);
      if (!result.ok) {
        toast(result.error, "error");
        return;
      }
      setContent(result.content);
      setSaved(JSON.stringify(result.content));
      toast("Salvo! O site já foi atualizado.", "success");
    });
  }, [content, dirty, saving, blocked, toast]);

  // Ctrl/Cmd + S salva
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  // Avisa antes de sair com alterações não salvas
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const go = (id: SectionId) => {
    setSection(id);
    if (id !== "trabalhos") setEditingProject(null);
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };

  let panel: ReactNode;
  switch (section) {
    case "abertura":
      panel = <HeroPanel />;
      break;
    case "manifesto":
      panel = <ManifestoPanel />;
      break;
    case "trabalhos":
      panel = <ProjectsPanel editingId={editingProject} onEdit={setEditingProject} />;
      break;
    case "arquivo":
      panel = <ArchivePanel />;
      break;
    case "sobre":
      panel = <AboutPanel />;
      break;
    case "contato":
      panel = <ContactPanel />;
      break;
    case "seo":
      panel = <SeoPanel />;
      break;
    case "biblioteca":
      panel = <LibraryPanel />;
      break;
    case "historico":
      panel = <HistoryPanel onLoad={(c) => setContent(c)} />;
      break;
  }

  return (
    <EditorContext value={ctx}>
      <div className="min-h-svh bg-[#f6f4f0] text-ink">
        {/* Barra superior */}
        <header className="sticky top-0 z-40 border-b border-ink/10 bg-[#f6f4f0]/85 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-6 md:py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink">
                <span className="h-2 w-2 rounded-full bg-safelight" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{content.identity.name}</p>
                <p className="flex items-center gap-1.5 text-[0.72rem] text-ink/50">
                  <span className={cn("h-1.5 w-1.5 rounded-full", dirty ? "bg-safelight" : "bg-emerald-500")} />
                  {saving ? "Salvando…" : dirty ? "Alterações não salvas" : "Tudo salvo"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2">
              <a href="/" target="_blank" rel="noreferrer" className="inline-flex whitespace-nowrap rounded-full px-3 py-2 text-sm text-ink/70 transition hover:bg-ink/5 hover:text-ink md:px-4">
                <span className="sm:hidden">Site ↗</span>
                <span className="hidden sm:inline">Ver site ↗</span>
              </a>
              <form action={logoutAction}>
                <Button type="submit" variant="ghost">
                  Sair
                </Button>
              </form>
              <Button variant="primary" onClick={save} disabled={!dirty || saving || blocked} title="Ctrl + S">
                {saving ? "Salvando…" : "Salvar"}
              </Button>
            </div>
          </div>
          {/* Navegação no celular */}
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="Seções">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={(e) => {
                  go(s.id);
                  e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                }}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm transition",
                  section === s.id ? "bg-ink text-paper" : "text-ink/60",
                )}
              >
                {s.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="flex">
          <aside className="sticky top-[57px] hidden h-[calc(100svh-57px)] w-60 shrink-0 flex-col justify-between border-r border-ink/10 px-4 py-6 md:flex">
            <nav className="space-y-0.5" aria-label="Seções">
              {SECTIONS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(s.id)}
                  className={cn(
                    "relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[0.9rem] transition",
                    section === s.id ? "text-paper" : "text-ink/65 hover:bg-ink/5 hover:text-ink",
                    i === 7 && "mt-6",
                  )}
                >
                  {section === s.id && (
                    <motion.span
                      layoutId="admin-nav"
                      className="absolute inset-0 rounded-xl bg-ink"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </nav>
            <p className="px-3 text-[0.72rem] leading-relaxed text-ink/40">
              Dica: use <kbd className="rounded border border-ink/15 px-1">Ctrl</kbd> + <kbd className="rounded border border-ink/15 px-1">S</kbd> para salvar.
            </p>
          </aside>

          <main ref={mainRef} className="min-w-0 flex-1 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-6 md:px-10 md:py-12">
            <div className="mx-auto mb-6 max-w-3xl space-y-3">
              {!storageReady && (
                <Notice tone="error">
                  <strong>Armazenamento não conectado.</strong> Para salvar alterações e enviar fotos, conecte um Vercel Blob
                  (acesso público) ao projeto na Vercel. Veja o passo a passo no README.
                </Notice>
              )}
              {loadError && (
                <Notice tone="error">
                  {loadError} Recarregue a página antes de editar. O botão Salvar fica bloqueado para não sobrescrever o
                  site com o conteúdo inicial.
                </Notice>
              )}
              {storageReady && usingDefaults && !loadError && (
                <Notice>
                  Este é o conteúdo inicial, importado do site antigo. Revise os textos e clique em <strong>Salvar</strong> para
                  publicar a primeira versão.
                </Notice>
              )}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={section + (editingProject ?? "")}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {panel}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Avisos */}
        <div className="pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                className={cn(
                  "pointer-events-auto rounded-2xl px-4 py-3 text-sm shadow-xl",
                  t.kind === "error" ? "bg-safelight text-white" : t.kind === "success" ? "bg-ink text-paper" : "bg-white text-ink ring-1 ring-ink/10",
                )}
                role="status"
              >
                {t.message}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </EditorContext>
  );
}

function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "error" }) {
  return (
    <div
      className={cn(
        "rounded-2xl px-4 py-3 text-[0.85rem] leading-relaxed",
        tone === "error" ? "bg-safelight/10 text-safelight" : "bg-ink/5 text-ink/70",
      )}
    >
      {children}
    </div>
  );
}
