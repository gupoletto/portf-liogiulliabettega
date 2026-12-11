"use client";

import { motion } from "motion/react";
import type { Media } from "@/lib/content/schema";
import { whatsappLink } from "@/lib/utils";
import { useEditor } from "./editor-context";
import { Button, Card, ITALIC_HINT, Panel, TextArea, TextField, Toggle } from "./fields";
import { MediaField, MediaGrid } from "./media";

const keepMedia = (m: Media) => m;

export function HeroPanel() {
  const { content, patch } = useEditor();
  const { identity, hero } = content;
  return (
    <Panel title="Abertura" description="A primeira tela do site: a vinheta de entrada, o banner sobre fundo preto e o visor com fotos que se abre ao rolar.">
      <Card title="Vinheta e banner">
        <TextField
          label="Texto da vinheta de entrada"
          placeholder="Portfólio Fotográfico"
          value={hero.introTitle}
          maxLength={60}
          onChange={(introTitle) => patch("hero", { introTitle })}
        />
        <TextArea
          label="Frase grande ao redor da foto"
          hint={`${ITALIC_HINT}. Cada linha aparece como uma linha; a última fica do outro lado da foto.`}
          rows={3}
          maxLength={160}
          value={hero.headline}
          onChange={(headline) => patch("hero", { headline })}
        />
        <MediaField
          label="Banner"
          hint="Aparece no topo da tela inicial. Use uma imagem com fundo preto puro, como o banner do Wix."
          value={hero.banner}
          onChange={(banner) => patch("hero", { banner })}
        />
      </Card>
      <Card title="Identidade">
        <TextField label="Nome" value={identity.name} maxLength={80} onChange={(name) => patch("identity", { name })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Função" value={identity.role} maxLength={80} onChange={(role) => patch("identity", { role })} />
          <TextField label="Cidade" value={identity.location} maxLength={80} onChange={(location) => patch("identity", { location })} />
        </div>
        <MediaField
          label="Logo (opcional)"
          hint="PNG ou SVG branco com fundo transparente. Sem logo, o nome aparece em texto."
          value={identity.logo}
          onChange={(logo) => patch("identity", { logo })}
        />
      </Card>
      <Card title="Visor de fotos" description="As fotos se alternam no visor e a primeira abre em tela cheia ao rolar. Fotos horizontais ficam melhores em computadores; verticais, em celulares.">
        <MediaGrid label="Fotos do visor" items={hero.images} max={12} create={keepMedia} onChange={(images) => patch("hero", { images })} />
        <TextArea
          label="Frase sobre a foto em tela cheia"
          rows={2}
          maxLength={200}
          value={hero.caption}
          onChange={(caption) => patch("hero", { caption })}
        />
      </Card>
    </Panel>
  );
}

export function ManifestoPanel() {
  const { content, patch } = useEditor();
  const { manifesto } = content;
  return (
    <Panel title="Manifesto" description="Uma frase de impacto que acende palavra por palavra conforme a pessoa rola a página.">
      <Card>
        <Toggle label="Mostrar manifesto" checked={manifesto.enabled} onChange={(enabled) => patch("manifesto", { enabled })} />
        <TextArea label="Frase" hint={ITALIC_HINT} rows={3} maxLength={400} value={manifesto.text} onChange={(text) => patch("manifesto", { text })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Assinatura" value={manifesto.author} maxLength={60} onChange={(author) => patch("manifesto", { author })} />
          <TextField label="Nota de rodapé" value={manifesto.note} maxLength={200} onChange={(note) => patch("manifesto", { note })} />
        </div>
      </Card>
    </Panel>
  );
}

export function ArchivePanel() {
  const { content, patch } = useEditor();
  const { archive } = content;
  return (
    <Panel title="Arquivo" description="As fotos em uma grade alinhada, entre a abertura e o Sobre. Nenhuma foto é cortada; clicar em uma delas abre o visualizador.">
      <Card>
        <Toggle label="Mostrar arquivo" checked={archive.enabled} onChange={(enabled) => patch("archive", { enabled })} />
        <TextField label="Título" value={archive.title} maxLength={60} onChange={(title) => patch("archive", { title })} />
        <TextArea label="Texto de apoio" rows={2} maxLength={400} value={archive.intro} onChange={(intro) => patch("archive", { intro })} />
      </Card>
      <Card>
        <MediaGrid label="Frames" hint="Arraste para reordenar." items={archive.images} max={120} create={keepMedia} onChange={(images) => patch("archive", { images })} />
      </Card>
    </Panel>
  );
}

export function AboutPanel() {
  const { content, patch } = useEditor();
  const { about } = content;
  const setFacts = (facts: typeof about.facts) => patch("about", { facts });

  return (
    <Panel title="Sobre" description="Sua apresentação: retrato, texto e informações rápidas.">
      <Card>
        <TextField label="Título da seção" value={about.title} maxLength={60} onChange={(title) => patch("about", { title })} />
        <TextArea label="Frase de destaque" hint={ITALIC_HINT} rows={2} maxLength={300} value={about.headline} onChange={(headline) => patch("about", { headline })} />
        <TextArea
          label="Texto"
          hint="Deixe uma linha em branco entre parágrafos"
          rows={8}
          maxLength={4000}
          value={about.text}
          onChange={(text) => patch("about", { text })}
        />
        <MediaField label="Retrato" value={about.portrait} onChange={(portrait) => patch("about", { portrait })} />
      </Card>
      <Card title="Informações rápidas" description="Aparecem como uma tabela abaixo do texto.">
        {about.facts.map((fact, i) => (
          <motion.div layout key={fact.id} className="grid grid-cols-[1fr_2fr_auto] items-end gap-3">
            <TextField label="Rótulo" value={fact.label} maxLength={60} onChange={(label) => setFacts(about.facts.map((f) => (f.id === fact.id ? { ...f, label } : f)))} />
            <TextField label="Valor" value={fact.value} maxLength={200} onChange={(value) => setFacts(about.facts.map((f) => (f.id === fact.id ? { ...f, value } : f)))} />
            <ListControls
              onUp={i > 0 ? () => setFacts(swap(about.facts, i, i - 1)) : undefined}
              onRemove={() => setFacts(about.facts.filter((f) => f.id !== fact.id))}
            />
          </motion.div>
        ))}
        {about.facts.length < 12 && (
          <Button onClick={() => setFacts([...about.facts, { id: crypto.randomUUID(), label: "", value: "" }])}>+ Adicionar informação</Button>
        )}
      </Card>
    </Panel>
  );
}

export function ContactPanel() {
  const { content, patch, update } = useEditor();
  const { contact, socials } = content;
  const setSocials = (next: typeof socials) => update((c) => ({ ...c, socials: next }));
  const wa = whatsappLink(contact.whatsapp, contact.whatsappMessage);

  return (
    <Panel title="Contato & redes" description="O rodapé do site, presente em todas as páginas. Os visitantes só podem clicar nestes botões; nada mais é editável fora do painel.">
      <Card>
        <TextArea label="Chamada" hint={ITALIC_HINT} rows={2} maxLength={200} value={contact.title} onChange={(title) => patch("contact", { title })} />
        <TextArea label="Texto" rows={2} maxLength={400} value={contact.text} onChange={(text) => patch("contact", { text })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="WhatsApp" hint="Com DDI e DDD" prefix="+" placeholder="5541999999999" value={contact.whatsapp} maxLength={40} onChange={(whatsapp) => patch("contact", { whatsapp: whatsapp.replace(/[^\d]/g, "") })} />
          <TextField label="E-mail (opcional)" type="email" value={contact.email} maxLength={120} onChange={(email) => patch("contact", { email })} />
        </div>
        <TextArea label="Mensagem pronta do WhatsApp" rows={2} maxLength={300} value={contact.whatsappMessage} onChange={(whatsappMessage) => patch("contact", { whatsappMessage })} />
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="inline-block text-sm text-ink/60 underline underline-offset-4 hover:text-ink">
            Testar link do WhatsApp ↗
          </a>
        )}
      </Card>
      <Card title="Redes sociais" description="Aparecem como botões no rodapé e no menu do celular.">
        {socials.map((social, i) => (
          <motion.div layout key={social.id} className="grid grid-cols-[1fr_2fr_auto] items-end gap-3">
            <TextField label="Nome" value={social.label} maxLength={60} onChange={(label) => setSocials(socials.map((s) => (s.id === social.id ? { ...s, label } : s)))} />
            <TextField label="Link" type="url" placeholder="https://" value={social.url} maxLength={500} onChange={(url) => setSocials(socials.map((s) => (s.id === social.id ? { ...s, url } : s)))} />
            <ListControls
              onUp={i > 0 ? () => setSocials(swap(socials, i, i - 1)) : undefined}
              onRemove={() => setSocials(socials.filter((s) => s.id !== social.id))}
            />
          </motion.div>
        ))}
        {socials.length < 12 && (
          <Button onClick={() => setSocials([...socials, { id: crypto.randomUUID(), label: "", url: "https://" }])}>+ Adicionar rede</Button>
        )}
      </Card>
    </Panel>
  );
}

export function SeoPanel() {
  const { content, patch } = useEditor();
  const { seo } = content;
  return (
    <Panel title="Google & compartilhamento" description="Como o site aparece nos resultados de busca e quando o link é enviado no WhatsApp, Instagram ou LinkedIn.">
      <Card>
        <TextField label="Título" value={seo.title} maxLength={80} onChange={(title) => patch("seo", { title })} />
        <TextArea label="Descrição" rows={3} maxLength={300} value={seo.description} onChange={(description) => patch("seo", { description })} />
        <MediaField label="Imagem de compartilhamento" hint="Ideal: horizontal, 1200×630" value={seo.image} onChange={(image) => patch("seo", { image })} />
      </Card>
      <Card title="Prévia">
        <div className="overflow-hidden rounded-xl border border-ink/10">
          {seo.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={seo.image.url} alt="" className="aspect-[1.91/1] w-full object-cover" />
          )}
          <div className="space-y-1 bg-paper/50 p-4">
            <p className="text-[0.95rem] font-medium">{seo.title.replace(/\*/g, "")}</p>
            <p className="line-clamp-2 text-sm text-ink/60">{seo.description}</p>
          </div>
        </div>
      </Card>
    </Panel>
  );
}

function ListControls({ onUp, onRemove }: { onUp?: () => void; onRemove: () => void }) {
  return (
    <div className="flex gap-1 pb-1">
      <button
        type="button"
        title="Mover para cima"
        aria-label="Mover para cima"
        disabled={!onUp}
        onClick={onUp}
        className="flex h-9 w-9 items-center justify-center rounded-full text-ink/60 transition hover:bg-ink/5 disabled:opacity-25"
      >
        ↑
      </button>
      <button
        type="button"
        title="Remover"
        aria-label="Remover"
        onClick={onRemove}
        className="flex h-9 w-9 items-center justify-center rounded-full text-safelight transition hover:bg-safelight/10"
      >
        ✕
      </button>
    </div>
  );
}

function swap<T>(list: T[], a: number, b: number) {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
