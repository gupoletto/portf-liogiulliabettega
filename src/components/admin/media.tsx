"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { listMediaAction } from "@/app/admin/actions";
import type { GalleryItem, Media } from "@/lib/content/schema";
import { formatBytes, type LibraryItem } from "@/lib/media";
import { cn } from "@/lib/utils";
import { useEditor } from "./editor-context";
import { Button, Segmented, TextField } from "./fields";
import { ACCEPT, mediaFromLibrary, uploadMedia } from "./upload";

/* ---------------- Miniatura ---------------- */

export function Thumb({ media, className, sizes = "160px" }: { media: Pick<Media, "url" | "type" | "poster" | "alt">; className?: string; sizes?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-ink/5", className)}>
      {media.type === "video" ? (
        media.poster ? (
          <Image src={media.poster} alt="" fill sizes={sizes} className="object-cover" />
        ) : (
          <video src={media.url} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
        )
      ) : (
        <Image src={media.url} alt={media.alt} fill sizes={sizes} className="object-cover" />
      )}
      {media.type === "video" && (
        <span className="label absolute bottom-1.5 left-1.5 rounded bg-ink/70 px-1.5 py-0.5 text-[0.55rem] text-paper">Vídeo</span>
      )}
    </span>
  );
}

/* ---------------- Uploads ---------------- */

type UploadJob = { id: string; name: string; percent: number; error?: string; done?: boolean };

export function useUploader() {
  const { toast, storageReady } = useEditor();
  const [jobs, setJobs] = useState<UploadJob[]>([]);

  const uploadFiles = useCallback(
    async (files: File[]): Promise<Media[]> => {
      if (!storageReady) {
        toast("Conecte o Vercel Blob ao projeto para enviar arquivos.", "error");
        return [];
      }
      const entries = files.map((file) => ({ file, job: { id: crypto.randomUUID(), name: file.name, percent: 0 } }));
      setJobs((j) => [...entries.map((e) => e.job), ...j]);
      const setJob = (id: string, patch: Partial<UploadJob>) =>
        setJobs((j) => j.map((job) => (job.id === id ? { ...job, ...patch } : job)));

      const results: Media[] = [];
      // envia em pequenos lotes para não sobrecarregar a conexão
      for (let i = 0; i < entries.length; i += 3) {
        const batch = entries.slice(i, i + 3);
        const settled = await Promise.allSettled(
          batch.map(({ file, job }) => uploadMedia(file, (percent) => setJob(job.id, { percent }))),
        );
        settled.forEach((r, k) => {
          const { job } = batch[k];
          if (r.status === "fulfilled") {
            results.push(r.value);
            setJob(job.id, { percent: 100, done: true });
          } else {
            const message = r.reason instanceof Error ? r.reason.message : "Falha no envio";
            setJob(job.id, { error: message });
            toast(`${job.name}: ${message}`, "error");
          }
        });
      }
      setTimeout(() => setJobs((j) => j.filter((job) => !job.done)), 2500);
      return results;
    },
    [storageReady, toast],
  );

  return { jobs, uploadFiles };
}

export function UploadList({ jobs }: { jobs: UploadJob[] }) {
  if (!jobs.length) return null;
  return (
    <ul className="space-y-2">
      {jobs.map((job) => (
        <li key={job.id} className="rounded-xl border border-ink/10 bg-white px-3 py-2">
          <div className="flex items-center justify-between gap-3 text-[0.8rem]">
            <span className="truncate">{job.name}</span>
            <span className={cn("label shrink-0", job.error ? "text-safelight" : "text-ink/50")}>
              {job.error ? "Erro" : job.done ? "Pronto" : `${Math.round(job.percent)}%`}
            </span>
          </div>
          {!job.error && (
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/8">
              <div className="h-full rounded-full bg-ink transition-[width]" style={{ width: `${job.percent}%` }} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Dropzone({ onFiles, multiple = true, children }: { onFiles: (files: File[]) => void; multiple?: boolean; children?: ReactNode }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
        over ? "border-ink bg-ink/5" : "border-ink/15",
      )}
    >
      <p className="font-serif text-2xl pointer-coarse:hidden">Arraste {multiple ? "fotos ou vídeos" : "uma foto"} aqui</p>
      <p className="hidden font-serif text-2xl pointer-coarse:block">Envie {multiple ? "fotos ou vídeos" : "uma foto"} do celular</p>
      <p className="text-[0.8rem] text-ink/50">JPG, PNG, WebP, GIF, MP4 ou WebM. Fotos grandes são otimizadas automaticamente.</p>
      <Button variant="primary" onClick={() => inputRef.current?.click()}>
        Escolher arquivos
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
      {children}
    </div>
  );
}

/* ---------------- Seletor de mídia (modal) ---------------- */

export function MediaPicker({
  open,
  multiple,
  onClose,
  onSelect,
}: {
  open: boolean;
  multiple: boolean;
  onClose: () => void;
  onSelect: (media: Media[]) => void;
}) {
  const [tab, setTab] = useState<"upload" | "library">("upload");
  const { jobs, uploadFiles } = useUploader();
  const [library, setLibrary] = useState<LibraryItem[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!open || tab !== "library" || library) return;
    listMediaAction()
      .then(setLibrary)
      .catch(() => setLibrary([]));
  }, [open, tab, library]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const close = () => {
    setSelected([]);
    onClose();
  };

  const handleFiles = async (files: File[]) => {
    const media = await uploadFiles(files);
    if (media.length) {
      setLibrary(null);
      onSelect(media);
      close();
    }
  };

  const toggle = (url: string) =>
    setSelected((s) => (s.includes(url) ? s.filter((u) => u !== url) : multiple ? [...s, url] : [url]));

  const confirm = () => {
    const items = (library ?? []).filter((i) => selected.includes(i.url));
    const ordered = selected.map((url) => items.find((i) => i.url === url)!).filter(Boolean);
    onSelect(ordered.map(mediaFromLibrary));
    close();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm md:items-center md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Escolher mídia"
            className="flex max-h-[92svh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-paper shadow-2xl md:rounded-3xl"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between gap-2 border-b border-ink/10 px-4 py-3 md:px-6 md:py-4">
              <Segmented
                label=""
                value={tab}
                onChange={setTab}
                options={[
                  { value: "upload", label: "Enviar arquivos" },
                  { value: "library", label: "Biblioteca" },
                ]}
              />
              <Button variant="ghost" onClick={close}>
                Fechar ✕
              </Button>
            </header>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 md:p-6" data-lenis-prevent>
              {tab === "upload" ? (
                <div className="space-y-4">
                  <Dropzone onFiles={handleFiles} multiple={multiple} />
                  <UploadList jobs={jobs} />
                </div>
              ) : library === null ? (
                <p className="py-16 text-center text-sm text-ink/50">Carregando biblioteca…</p>
              ) : library.length === 0 ? (
                <p className="py-16 text-center text-sm text-ink/50">Nenhum arquivo enviado ainda.</p>
              ) : (
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                  {library.map((item) => {
                    const order = selected.indexOf(item.url);
                    return (
                      <li key={item.url}>
                        <button
                          type="button"
                          onClick={() => toggle(item.url)}
                          className={cn(
                            "group relative block w-full overflow-hidden rounded-xl ring-offset-2 ring-offset-paper transition",
                            order >= 0 ? "ring-2 ring-ink" : "hover:opacity-85",
                          )}
                        >
                          <Thumb media={{ ...item, alt: item.name }} className="aspect-square" />
                          {order >= 0 && (
                            <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-paper">
                              {multiple ? order + 1 : "✓"}
                            </span>
                          )}
                        </button>
                        <p className="label mt-1 truncate text-[0.55rem] text-ink/45">{formatBytes(item.size)}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {tab === "library" && (
              <footer className="flex items-center justify-between gap-4 border-t border-ink/10 px-6 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
                <span className="text-sm text-ink/50">
                  {selected.length ? `${selected.length} selecionada(s)` : "Clique para selecionar"}
                </span>
                <Button variant="primary" disabled={!selected.length} onClick={confirm}>
                  Usar {multiple ? "selecionadas" : "esta"}
                </Button>
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Campo de mídia única ---------------- */

export function MediaField({
  label,
  hint,
  value,
  onChange,
  allowRemove = true,
}: {
  label: string;
  hint?: string;
  value: Media | null;
  onChange: (media: Media | null) => void;
  allowRemove?: boolean;
}) {
  const [picking, setPicking] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-[0.8rem] font-medium text-ink/80">
        {label}
        {hint && <span className="ml-2 font-normal text-ink/45">{hint}</span>}
      </p>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="group relative aspect-[4/5] w-32 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-paper/60"
        >
          {value ? (
            <>
              <Thumb media={value} className="h-full w-full" />
              <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-xs text-paper opacity-0 transition group-hover:opacity-100">
                Trocar
              </span>
            </>
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-ink/45">+ Escolher</span>
          )}
        </button>
        {value && (
          <div className="flex flex-1 flex-col gap-3">
            <TextField
              label="Descrição da imagem (acessibilidade)"
              value={value.alt}
              maxLength={300}
              placeholder="Ex.: Retrato em preto e branco de mulher sorrindo"
              onChange={(alt) => onChange({ ...value, alt })}
            />
            <div className="flex gap-2">
              <Button onClick={() => setPicking(true)}>Trocar</Button>
              {allowRemove && (
                <Button variant="danger" onClick={() => onChange(null)}>
                  Remover
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
      <MediaPicker open={picking} multiple={false} onClose={() => setPicking(false)} onSelect={([m]) => m && onChange(m)} />
    </div>
  );
}

/* ---------------- Grade de mídias (reordenável) ---------------- */

type GridProps<T extends Media> = {
  label: string;
  hint?: string;
  items: T[];
  onChange: (items: T[]) => void;
  create: (media: Media) => T;
  /** Campos extras de cada item (legenda, tamanho...) */
  renderDetails?: (item: T, update: (item: T) => void) => ReactNode;
  max?: number;
};

export function MediaGrid<T extends Media>({ label, hint, items, onChange, create, renderDetails, max = 200 }: GridProps<T>) {
  const [picking, setPicking] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const { jobs, uploadFiles } = useUploader();

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const add = (media: Media[]) => onChange([...items, ...media.map(create)].slice(0, max));
  const editingItem = items.find((i) => i.id === editing);

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <p className="text-[0.8rem] font-medium text-ink/80">
          {label} <span className="font-normal text-ink/45">({items.length})</span>
          {hint && <span className="mt-0.5 block font-normal text-ink/45">{hint}</span>}
        </p>
        <Button onClick={() => setPicking(true)}>+ Adicionar</Button>
      </div>

      <div
        onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
        onDrop={async (e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          add(await uploadFiles(Array.from(e.dataTransfer.files)));
        }}
        className="rounded-2xl border border-dashed border-ink/15 p-3"
      >
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink/45">Arraste arquivos aqui ou clique em “Adicionar”.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {items.map((item, i) => (
              <motion.li key={item.id} layout transition={{ type: "spring", stiffness: 500, damping: 40 }}>
                <div
                  draggable
                  onDragStart={(e) => {
                    setDragId(item.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnter={() => {
                    if (!dragId || dragId === item.id) return;
                    move(items.findIndex((x) => x.id === dragId), i);
                  }}
                  onDragOver={(e) => dragId && e.preventDefault()}
                  onDragEnd={() => setDragId(null)}
                  className={cn(
                    "group relative cursor-grab overflow-hidden rounded-xl active:cursor-grabbing",
                    dragId === item.id && "opacity-40",
                    editing === item.id && "ring-2 ring-ink ring-offset-2 ring-offset-white",
                  )}
                >
                  <Thumb media={item} className="aspect-square" />
                  <span className="label absolute left-1.5 top-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[0.55rem]">{i + 1}</span>
                  {!item.alt && (
                    <span title="Sem descrição" className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-safelight" />
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-ink/80 to-transparent p-1.5 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100">
                    <IconButton label="Mover para trás" onClick={() => move(i, i - 1)}>←</IconButton>
                    <IconButton label="Editar detalhes" onClick={() => setEditing(editing === item.id ? null : item.id)}>✎</IconButton>
                    <IconButton label="Remover" onClick={() => onChange(items.filter((x) => x.id !== item.id))}>✕</IconButton>
                    <IconButton label="Mover para frente" onClick={() => move(i, i + 1)}>→</IconButton>
                  </div>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <UploadList jobs={jobs} />
        </div>
      </div>

      <AnimatePresence>
        {editingItem && (
          <motion.div
            key={editingItem.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex flex-col gap-4 rounded-2xl bg-paper/70 p-4 sm:flex-row">
              <Thumb media={editingItem} className="aspect-[4/5] w-24 shrink-0 rounded-lg" sizes="96px" />
              <div className="flex-1 space-y-4">
                <TextField
                  label="Descrição da imagem (acessibilidade)"
                  value={editingItem.alt}
                  maxLength={300}
                  onChange={(alt) => onChange(items.map((x) => (x.id === editingItem.id ? { ...x, alt } : x)))}
                />
                {renderDetails?.(editingItem, (updated) => onChange(items.map((x) => (x.id === updated.id ? updated : x))))}
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  Concluir
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <MediaPicker open={picking} multiple onClose={() => setPicking(false)} onSelect={add} />
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-xs text-ink transition hover:bg-white pointer-coarse:h-9 pointer-coarse:w-9 pointer-coarse:text-sm"
    >
      {children}
    </button>
  );
}

/** Opções extras dos itens da galeria de projeto. */
export function galleryDetails(item: GalleryItem, update: (item: GalleryItem) => void) {
  return (
    <>
      <TextField label="Legenda" value={item.caption} maxLength={300} onChange={(caption) => update({ ...item, caption })} />
      <Segmented
        label="Tamanho na página"
        value={item.size}
        onChange={(size) => update({ ...item, size })}
        options={[
          { value: "auto", label: "Automático" },
          { value: "full", label: "Inteira" },
          { value: "half", label: "Metade" },
        ]}
      />
    </>
  );
}
