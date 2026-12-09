"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { deleteMediaAction, listHistoryAction, listMediaAction, loadVersionAction } from "@/app/admin/actions";
import type { SiteContent } from "@/lib/content/schema";
import type { HistoryEntry } from "@/lib/content/store";
import { formatBytes, type LibraryItem } from "@/lib/media";
import { cn } from "@/lib/utils";
import { useEditor } from "./editor-context";
import { Button, Card, Panel } from "./fields";
import { Dropzone, Thumb, UploadList, useUploader } from "./media";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" });

export function LibraryPanel() {
  const { content, toast, storageReady } = useEditor();
  const { jobs, uploadFiles } = useUploader();
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(() => {
    listMediaAction()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  useEffect(refresh, [refresh]);

  const json = useMemo(() => JSON.stringify(content), [content]);
  const inUse = (url: string) => json.includes(url);

  const remove = () => {
    const used = selected.filter(inUse);
    const message = used.length
      ? `${used.length} arquivo(s) selecionado(s) ainda estão em uso no site. Excluir mesmo assim? Eles vão sumir das páginas.`
      : `Excluir ${selected.length} arquivo(s) permanentemente?`;
    if (!window.confirm(message)) return;
    startTransition(async () => {
      await deleteMediaAction(selected);
      setSelected([]);
      toast("Arquivos excluídos.", "success");
      refresh();
    });
  };

  return (
    <Panel
      title="Biblioteca"
      description="Todos os arquivos enviados. Os marcados como “em uso” aparecem em alguma parte do site."
      actions={
        selected.length > 0 && (
          <Button variant="danger" disabled={pending} onClick={remove}>
            Excluir {selected.length} selecionado(s)
          </Button>
        )
      }
    >
      {storageReady && (
        <Card>
          <Dropzone
            onFiles={async (files) => {
              const uploaded = await uploadFiles(files);
              if (uploaded.length) {
                toast(`${uploaded.length} arquivo(s) enviado(s). Use-os em qualquer seção.`, "success");
                refresh();
              }
            }}
          />
          <UploadList jobs={jobs} />
        </Card>
      )}

      <Card>
        {items === null ? (
          <p className="py-10 text-center text-sm text-ink/50">Carregando…</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink/50">
            {storageReady ? "Nenhum arquivo enviado ainda." : "Conecte o Vercel Blob para usar a biblioteca."}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item) => {
              const isSelected = selected.includes(item.url);
              return (
                <li key={item.url}>
                  <button
                    type="button"
                    onClick={() => setSelected((s) => (isSelected ? s.filter((u) => u !== item.url) : [...s, item.url]))}
                    className={cn(
                      "relative block w-full overflow-hidden rounded-xl ring-offset-2 transition",
                      isSelected ? "ring-2 ring-safelight" : "hover:opacity-85",
                    )}
                  >
                    <Thumb media={{ ...item, alt: item.name }} className="aspect-square" />
                    {inUse(item.url) && (
                      <span className="label absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[0.55rem]">Em uso</span>
                    )}
                  </button>
                  <div className="mt-1.5 flex justify-between gap-2 text-[0.7rem] text-ink/50">
                    <span>
                      {item.width}×{item.height}
                    </span>
                    <span>{formatBytes(item.size)}</span>
                  </div>
                  <a href={item.url} target="_blank" rel="noreferrer" className="text-[0.7rem] text-ink/40 underline-offset-2 hover:underline">
                    Abrir original ↗
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </Panel>
  );
}

export function HistoryPanel({ onLoad }: { onLoad: (content: SiteContent) => void }) {
  const { toast, storageReady } = useEditor();
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    listHistoryAction()
      .then(setEntries)
      .catch(() => setEntries([]));
  }, []);

  const load = (url: string) =>
    startTransition(async () => {
      const result = await loadVersionAction(url);
      if (!result.ok) return toast(result.error, "error");
      onLoad(result.content);
      toast("Versão carregada no editor. Revise e clique em Salvar para publicá-la.", "info");
    });

  return (
    <Panel
      title="Histórico"
      description="Cada vez que você salva, uma cópia fica guardada aqui (as 30 mais recentes). Carregue uma versão antiga para desfazer mudanças."
    >
      <Card>
        {entries === null ? (
          <p className="py-10 text-center text-sm text-ink/50">Carregando…</p>
        ) : entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink/50">
            {storageReady ? "Nenhuma versão salva ainda." : "Conecte o Vercel Blob para guardar versões."}
          </p>
        ) : (
          <ul className="-my-2 divide-y divide-ink/8">
            {entries.map((entry, i) => (
              <li key={entry.url} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-[0.95rem]">{dateFormat.format(new Date(entry.uploadedAt))}</p>
                  <p className="label mt-0.5 text-ink/40">{i === 0 ? "Versão publicada" : formatBytes(entry.size)}</p>
                </div>
                <Button disabled={pending} onClick={() => load(entry.url)}>
                  Carregar
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Panel>
  );
}
