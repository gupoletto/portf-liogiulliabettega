"use client";

import { AnimatePresence, motion, Reorder, useDragControls } from "motion/react";
import { useState } from "react";
import type { GalleryItem, Media, Project } from "@/lib/content/schema";
import { cn, plain, slugify } from "@/lib/utils";
import { useEditor } from "./editor-context";
import { Button, Card, ITALIC_HINT, Panel, Segmented, TextArea, TextField, Toggle } from "./fields";
import { galleryDetails, MediaField, MediaGrid, Thumb } from "./media";

const toGalleryItem = (media: Media): GalleryItem => ({ ...media, size: "auto", caption: "" });

export function ProjectsPanel({ editingId, onEdit }: { editingId: string | null; onEdit: (id: string | null) => void }) {
  const { content, patch, update } = useEditor();
  const { projects, work } = content;
  const editing = projects.find((p) => p.id === editingId);

  const setProjects = (next: Project[]) => update((c) => ({ ...c, projects: next }));

  const create = () => {
    const base = "novo-projeto";
    let slug = base;
    for (let n = 2; projects.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
    const project: Project = {
      id: crypto.randomUUID(),
      slug,
      title: "Novo projeto",
      category: "",
      year: String(new Date().getFullYear()),
      client: "",
      summary: "",
      description: "",
      cover: null,
      gallery: [],
      tone: "dark",
      published: false,
    };
    setProjects([project, ...projects]);
    onEdit(project.id);
  };

  if (editing) {
    return (
      <ProjectForm
        key={editing.id}
        project={editing}
        others={projects.filter((p) => p.id !== editing.id)}
        onBack={() => onEdit(null)}
        onChange={(p) => setProjects(projects.map((x) => (x.id === p.id ? p : x)))}
        onDelete={() => {
          setProjects(projects.filter((x) => x.id !== editing.id));
          onEdit(null);
        }}
      />
    );
  }

  return (
    <Panel
      title="Trabalhos"
      description="Arraste pela alça ⋮⋮ para mudar a ordem em que os projetos aparecem no site. Projetos em rascunho ficam ocultos para os visitantes."
      actions={
        <Button variant="primary" onClick={create}>
          + Novo projeto
        </Button>
      }
    >
      <Card>
        <Reorder.Group axis="y" values={projects} onReorder={setProjects} className="-my-2 divide-y divide-ink/8">
          {projects.map((project, i) => (
            <ProjectRow key={project.id} project={project} index={i} onEdit={() => onEdit(project.id)} />
          ))}
        </Reorder.Group>
        {projects.length === 0 && <p className="py-6 text-center text-sm text-ink/50">Nenhum projeto ainda.</p>}
      </Card>

      <Card title="Textos da seção">
        <TextField label="Título" value={work.title} maxLength={60} onChange={(title) => patch("work", { title })} />
        <TextArea label="Introdução" rows={2} maxLength={400} value={work.intro} onChange={(intro) => patch("work", { intro })} />
      </Card>
    </Panel>
  );
}

/** Linha reordenável. Só a alça inicia o arraste, para não atrapalhar a rolagem no celular. */
function ProjectRow({ project, index, onEdit }: { project: Project; index: number; onEdit: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={project}
      dragListener={false}
      dragControls={controls}
      className="flex items-center gap-3 bg-white py-3 md:gap-4"
      whileDrag={{ scale: 1.02, boxShadow: "0 12px 30px rgba(0,0,0,0.12)", borderRadius: 16 }}
    >
      <button
        type="button"
        aria-label="Arrastar para reordenar"
        onPointerDown={(e) => controls.start(e)}
        className="-ml-2 flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-ink/35 hover:bg-ink/5 active:cursor-grabbing"
      >
        ⋮⋮
      </button>
      <span className="label hidden w-5 text-ink/35 sm:inline">{String(index + 1).padStart(2, "0")}</span>
      {project.cover ? (
        <Thumb media={project.cover} className="aspect-[4/5] w-11 shrink-0 rounded-md md:w-12" sizes="48px" />
      ) : (
        <span className="aspect-[4/5] w-11 shrink-0 rounded-md bg-ink/5 md:w-12" />
      )}
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <p className="truncate font-serif text-xl leading-tight md:text-2xl">{plain(project.title) || "Sem título"}</p>
        <p className="label mt-1 truncate text-ink/45">
          {project.published ? "" : "Rascunho · "}
          {[project.category, project.year, `${project.gallery.length} mídias`].filter(Boolean).join(" · ")}
        </p>
      </button>
      <span
        className={cn(
          "label hidden rounded-full px-2.5 py-1 text-[0.6rem] sm:inline",
          project.published ? "bg-emerald-50 text-emerald-700" : "bg-ink/5 text-ink/50",
        )}
      >
        {project.published ? "Publicado" : "Rascunho"}
      </span>
      <Button onClick={onEdit}>Editar</Button>
    </Reorder.Item>
  );
}

function ProjectForm({
  project,
  others,
  onChange,
  onBack,
  onDelete,
}: {
  project: Project;
  others: Project[];
  onChange: (p: Project) => void;
  onBack: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  // o endereço acompanha o título enquanto não for editado à mão
  const [slugLinked, setSlugLinked] = useState(project.slug === slugify(project.title) || project.slug.startsWith("novo-projeto"));
  const set = (patch: Partial<Project>) => onChange({ ...project, ...patch });
  const slugTaken = others.some((p) => p.slug === project.slug);

  return (
    <Panel
      title={plain(project.title) || "Sem título"}
      description={
        <button type="button" onClick={onBack} className="underline-offset-4 hover:underline">
          ← Voltar para todos os projetos
        </button>
      }
      actions={
        project.published ? (
          <a href={`/projetos/${project.slug}`} target="_blank" rel="noreferrer" className="text-sm text-ink/60 underline underline-offset-4 hover:text-ink">
            Ver no site ↗
          </a>
        ) : null
      }
    >
      <Card>
        <Toggle
          label={project.published ? "Publicado" : "Rascunho"}
          hint={project.published ? "Visível para todos depois de salvar." : "Oculto do site até você publicar."}
          checked={project.published}
          onChange={(published) => set({ published })}
        />
        <TextField
          label="Título"
          hint={ITALIC_HINT}
          value={project.title}
          maxLength={120}
          onChange={(title) => set(slugLinked ? { title, slug: slugify(title) || project.slug } : { title })}
        />
        <div>
          <TextField
            label="Endereço da página"
            prefix="/projetos/"
            value={project.slug}
            maxLength={80}
            onChange={(slug) => {
              setSlugLinked(false);
              set({ slug: slugify(slug) });
            }}
          />
          {slugTaken && <p className="mt-1.5 text-[0.78rem] text-safelight">Outro projeto já usa este endereço.</p>}
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Categoria" placeholder="Retrato · Estúdio" value={project.category} maxLength={80} onChange={(category) => set({ category })} />
          <TextField label="Ano" value={project.year} maxLength={20} onChange={(year) => set({ year })} />
          <TextField label="Cliente / local" value={project.client} maxLength={120} onChange={(client) => set({ client })} />
        </div>
        <TextArea label="Resumo" hint="Uma frase curta, aparece em destaque" rows={2} maxLength={280} value={project.summary} onChange={(summary) => set({ summary })} />
        <TextArea
          label="Descrição"
          hint="Deixe uma linha em branco entre parágrafos"
          rows={6}
          maxLength={6000}
          value={project.description}
          onChange={(description) => set({ description })}
        />
      </Card>

      <Card title="Capa" description="Aparece na lista de trabalhos e se transforma na imagem principal ao abrir o projeto.">
        <MediaField label="Imagem de capa" value={project.cover} onChange={(cover) => set({ cover })} />
      </Card>

      <Card title="Galeria" description="Fotos horizontais ocupam a largura toda; verticais formam pares. Clique em ✎ para ajustar legenda e tamanho.">
        <MediaGrid
          label="Mídias"
          items={project.gallery}
          create={toGalleryItem}
          renderDetails={galleryDetails}
          onChange={(gallery) => set({ gallery })}
        />
        <Segmented
          label="Fundo da galeria"
          value={project.tone}
          onChange={(tone) => set({ tone })}
          options={[
            { value: "dark", label: "Escuro" },
            { value: "light", label: "Claro" },
          ]}
        />
      </Card>

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-safelight/20 p-5">
        <div>
          <p className="text-sm font-medium">Excluir projeto</p>
          <p className="text-[0.78rem] text-ink/50">As fotos continuam na biblioteca.</p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {confirmDelete ? (
            <motion.div key="confirm" className="flex gap-2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancelar
              </Button>
              <Button variant="danger" className="bg-safelight/10" onClick={onDelete}>
                Sim, excluir
              </Button>
            </motion.div>
          ) : (
            <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                Excluir
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}
