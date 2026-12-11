import type { GalleryItem, Media, Project, SiteContent } from "./schema";
import { seedMedia } from "./seed-media";

type SeedKey = keyof typeof seedMedia;

function media(key: SeedKey, alt: string): Media {
  return { ...seedMedia[key], alt };
}

function gallery(project: string, items: [SeedKey, string][]): GalleryItem[] {
  return items.map(([key, alt]) => ({
    ...media(key, alt),
    id: `${project}-${key}`,
    size: "auto",
    caption: "",
  }));
}

const projects: Project[] = [
  {
    id: "luz-e-sombra",
    slug: "luz-e-sombra",
    title: "Luz & *Sombra*",
    category: "Retrato · Estúdio",
    year: "2025",
    client: "Ensaio autoral",
    summary: "Retratos em estúdio sobre contraste, gesto e silêncio.",
    description:
      "Ensaios de retrato em estúdio explorando contraste, gesto e silêncio.\n\nA luz recorta o essencial e deixa a sombra contar o resto — cada pose é uma pausa entre um movimento e outro.",
    cover: media("estudio1", "Retrato em preto e branco de mulher em estúdio"),
    gallery: gallery("luz-e-sombra", [
      ["estudio2", "Mulher com o rosto voltado para cima em luz dura"],
      ["ruiva", "Retrato de mulher ruiva em luz baixa"],
      ["estudio3", "Mulher sentada em estúdio, preto e branco"],
      ["estudio4", "Mulher em movimento com o cabelo no ar"],
      ["grito", "Retrato expressivo de homem com as mãos na cabeça"],
    ]),
    tone: "dark",
    published: true,
  },
  {
    id: "em-cena",
    slug: "em-cena",
    title: "Em *Cena*",
    category: "Palco · Performance",
    year: "2025",
    client: "Espetáculo de dança",
    summary: "O movimento e a entrega do palco congelados no instante certo.",
    description:
      "Registro de espetáculos e performances — o movimento, a entrega e a energia do palco congelados no instante certo.\n\nLuz cênica, figurino e expressão se encontram em frames que guardam o ritmo da apresentação.",
    cover: media("performance", "Performer sentada no palco com meia arrastão vermelha"),
    gallery: gallery("em-cena", [
      ["bailarina", "Bailarina de saia branca sorrindo no palco"],
      ["vermelho", "Retrato de mulher com blusa vermelha em fundo preto"],
      ["palco", "Grupo de dançarinas no palco diante de um telão"],
    ]),
    tone: "dark",
    published: true,
  },
  {
    id: "ao-vivo",
    slug: "ao-vivo",
    title: "Ao *Vivo*",
    category: "Música · Evento",
    year: "2025",
    client: "Apresentação musical",
    summary: "A atmosfera do lugar, as mãos no instrumento e a emoção de quem toca.",
    description:
      "Cobertura de apresentações musicais: a atmosfera do lugar, as mãos no instrumento e a emoção de quem toca.\n\nUm olhar atento aos detalhes que fazem a música acontecer.",
    cover: media("voz", "Cantor tocando violão ao microfone"),
    gallery: gallery("ao-vivo", [
      ["piano", "Mãos sobre o teclado de um piano"],
      ["baixo", "Músico tocando baixo diante da partitura"],
      ["sorriso", "Músico sorrindo com o contrabaixo"],
    ]),
    tone: "dark",
    published: true,
  },
  {
    id: "cidade",
    slug: "cidade",
    title: "Cidade",
    category: "Retrato · Urbano",
    year: "2025",
    client: "Curitiba, PR",
    summary: "Arquitetura, muros e personalidade no mesmo enquadramento.",
    description:
      "Retratos urbanos em Curitiba, onde arquitetura, muros e personalidade dividem o mesmo enquadramento.\n\nA cidade como cenário e como personagem.",
    cover: media("grafite", "Homem diante de muro grafitado, preto e branco"),
    gallery: gallery("cidade", [
      ["bone", "Homem de boné com as mãos na cabeça diante de grafite"],
      ["mon", "Homem sentado sob a curva do Museu Oscar Niemeyer"],
      ["noite", "Pedestre atravessando a rua à noite"],
    ]),
    tone: "light",
    published: true,
  },
  {
    id: "respiro",
    slug: "respiro",
    title: "*Respiro*",
    category: "Natureza · Paisagem",
    year: "2025",
    client: "Curitiba, PR",
    summary: "Cor, textura e pausa no meio da rotina.",
    description:
      "Detalhes da natureza e da paisagem curitibana — cor, textura e pausa no meio da rotina.",
    cover: media("estufa", "Estufa do Jardim Botânico de Curitiba sob céu azul"),
    gallery: gallery("respiro", [
      ["cascata", "Pequena cascata entre samambaias"],
      ["flores", "Canteiro de flores vermelhas"],
      ["folhas", "Folhas verdes com gotas de chuva"],
    ]),
    tone: "light",
    published: true,
  },
  {
    id: "celebrar",
    slug: "celebrar",
    title: "Celebrar",
    category: "Evento · Família",
    year: "2025",
    client: "Aniversário",
    summary: "Afeto, mesa posta e histórias que atravessam gerações.",
    description:
      "Momentos de família e celebrações que merecem ser lembrados: afeto, mesa posta e histórias que atravessam gerações.",
    cover: media("familia", "Avó abraçada às netas, preto e branco"),
    gallery: gallery("celebrar", [
      ["bolo", "Bolo de aniversário de 92 anos com flores"],
      ["doces", "Mesa de doces com pudim e tortas"],
    ]),
    tone: "light",
    published: true,
  },
];

const archiveKeys: [SeedKey, string][] = [
  ["estudio2", "Retrato em preto e branco"],
  ["estufa", "Estufa do Jardim Botânico"],
  ["performance", "Performer no palco"],
  ["grafite", "Retrato urbano diante de grafite"],
  ["piano", "Mãos ao piano"],
  ["ruiva", "Retrato em luz baixa"],
  ["flores", "Flores vermelhas"],
  ["bailarina", "Bailarina no palco"],
  ["mon", "Museu Oscar Niemeyer"],
  ["familia", "Família reunida"],
  ["estudio4", "Movimento em estúdio"],
  ["voz", "Cantor ao vivo"],
  ["folhas", "Folhas com gotas de chuva"],
  ["noite", "Rua à noite"],
  ["vermelho", "Retrato com blusa vermelha"],
  ["bolo", "Bolo de aniversário"],
  ["grito", "Retrato expressivo"],
  ["cascata", "Cascata entre samambaias"],
  ["baixo", "Músico e partitura"],
  ["estudio1", "Retrato em estúdio"],
  ["palco", "Dançarinas no palco"],
  ["bone", "Retrato urbano"],
  ["doces", "Mesa de doces"],
  ["sorriso", "Músico sorrindo"],
  ["estudio3", "Retrato sentado"],
];

export const defaultContent: SiteContent = {
  version: 1,
  updatedAt: "2026-01-01T00:00:00.000Z",
  identity: {
    name: "Giullia Bettega",
    role: "Visual Creator",
    location: "Curitiba, PR",
    timezone: "America/Sao_Paulo",
    logo: null,
  },
  hero: {
    introTitle: "Portfólio Fotográfico",
    banner: media("banner", "Giullia Bettega"),
    headline: "Capturando\nmomentos que\nmerecem serem *vistos de novo*",
    caption: "Fotografia, vídeo e identidade visual para marcas e pessoas.",
    images: [
      media("estudio1", "Retrato em preto e branco"),
      media("performance", "Performer no palco"),
      media("estufa", "Estufa do Jardim Botânico"),
      media("grafite", "Retrato urbano"),
      media("voz", "Cantor ao vivo"),
      media("ruiva", "Retrato em luz baixa"),
    ],
  },
  manifesto: {
    enabled: true,
    text: "Capturando momentos que merecem serem *vistos de novo*",
    author: "Giu",
    note: "Fotografia · Vídeo · Identidade visual · Branding",
  },
  work: {
    title: "Trabalhos",
    intro: "Uma seleção de ensaios, coberturas e projetos — cada um com uma história para contar.",
  },
  archive: {
    enabled: true,
    title: "Arquivo",
    intro: "Uma seleção de fotografias — clique para ver em tela cheia.",
    images: archiveKeys.map(([key, alt]) => ({ ...media(key, alt), id: `archive-${key}` })),
  },
  about: {
    title: "Sobre",
    headline: "Apaixonada por comunicação visual, criatividade e *conexões humanas.*",
    text:
      "Já atuei com fotografia, produção de vídeos e identidade visual para marcas e pessoas.\n\nHoje, direciono meu olhar para branding e comportamento do consumidor, explorando a neurociência para entender como percebemos, sentimos e nos conectamos com marcas.\n\nAcredito em histórias que criam conexão, porque marcas fortes não só comunicam — elas permanecem.",
    portrait: media("retrato", "Retrato de Giullia Bettega em preto e branco"),
    facts: [
      { id: "f1", label: "Base", value: "Nascida em Curitiba, PR" },
      { id: "f2", label: "Formação", value: "Graduanda de Publicidade & Propaganda" },
      { id: "f3", label: "Atuação", value: "Fotografia, vídeo, identidade visual e branding" },
    ],
  },
  contact: {
    title: "Vamos criar algo que mereça ser *visto de novo?*",
    text: "Ensaios, eventos, marcas e projetos visuais. Me conta a sua ideia.",
    email: "",
    whatsapp: "5541997892844",
    whatsappMessage: "Oi, Giu! Vi seu portfólio e quero conversar sobre um projeto.",
  },
  socials: [
    { id: "s1", label: "Instagram", url: "https://www.instagram.com/giulliabettega/" },
    { id: "s2", label: "LinkedIn", url: "https://www.linkedin.com/in/giulliabettega/" },
    { id: "s3", label: "WhatsApp", url: "https://wa.me/5541997892844" },
  ],
  seo: {
    title: "Giullia Bettega — Visual Creator",
    description:
      "Portfólio de Giullia Bettega, Visual Creator em Curitiba: fotografia, vídeo, identidade visual e branding.",
    image: media("estudio1", "Retrato em preto e branco"),
  },
  projects,
};
