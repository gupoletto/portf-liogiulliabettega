import "server-only";
import { del, get, list, put } from "@vercel/blob";
import { cacheLife, cacheTag } from "next/cache";
import { contentSchema, type SiteContent } from "./schema";
import { defaultContent } from "./defaults";

export const CONTENT_TAG = "content";
/**
 * O Blob é público, então o conteúdo é salvo com sufixo aleatório (URL impossível de adivinhar)
 * e localizado via `list()`, que exige o token do servidor. Assim rascunhos não ficam expostos.
 */
/**
 * Fora da produção (computador local, previews), o conteúdo salvo vai para uma pasta própria:
 * o painel local nunca altera o site no ar. Enquanto essa pasta estiver vazia, lê-se o de produção.
 */
const NAMESPACE = process.env.VERCEL_ENV === "production" ? "" : `${process.env.VERCEL_ENV ?? "local"}/`;
const PRODUCTION_LIVE_PREFIX = "content/live/";
const LIVE_PREFIX = `${NAMESPACE}content/live/`;
const HISTORY_PREFIX = `${NAMESPACE}content/history/`;
const HISTORY_LIMIT = 30;

/** Confere se o caminho é de uma versão do histórico deste ambiente. */
export function isHistoryPath(pathname: string) {
  return pathname.startsWith(`/${HISTORY_PREFIX}`);
}

export function isStorageConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** Conteúdo público do site, cacheado e invalidado a cada salvamento. */
export async function getContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  // `updateTag` invalida na hora a cada salvamento; a revalidação diária é só uma garantia extra
  cacheLife("days");
  const { content, transient } = await readContent();
  // Falha passageira de rede: lança erro para não guardar o conteúdo inicial no cache;
  // o site continua servindo a última versão boa até a próxima tentativa.
  if (transient) throw new Error("Falha temporária ao ler o conteúdo");
  return content;
}

export async function getPublishedProjects() {
  const content = await getContent();
  return content.projects.filter((p) => p.published);
}

type ReadResult = { content: SiteContent; source: "storage" | "default"; error?: string; transient?: boolean };

/** Lê sempre a versão mais recente direto do armazenamento (sem cache). */
export async function readContent(): Promise<ReadResult> {
  if (!isStorageConfigured()) return { content: defaultContent, source: "default" };
  try {
    const url = (await findLiveUrl(LIVE_PREFIX)) ?? (NAMESPACE ? await findLiveUrl(PRODUCTION_LIVE_PREFIX) : null);
    const raw = url ? await readJson(url) : null;
    if (raw === null) return { content: defaultContent, source: "default" };
    const parsed = parseContent(raw);
    if (!parsed.success) {
      console.error("[content] conteúdo salvo inválido", parsed.error);
      return { content: defaultContent, source: "default", error: "O conteúdo salvo está inválido." };
    }
    return { content: parsed.data, source: "storage" };
  } catch (error) {
    console.error("[content] falha ao ler o conteúdo", error);
    return { content: defaultContent, source: "default", error: "Não foi possível ler o conteúdo salvo.", transient: true };
  }
}

export function parseContent(raw: unknown) {
  return contentSchema.safeParse(mergeWithDefaults(defaultContent, raw));
}

export async function writeContent(content: SiteContent): Promise<SiteContent> {
  const data: SiteContent = { ...content, updatedAt: new Date().toISOString() };
  const body = JSON.stringify(data);
  const live = await put(`${LIVE_PREFIX}site.json`, body, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: true,
  });
  // remove as cópias anteriores só depois que a nova foi gravada
  const { blobs } = await list({ prefix: LIVE_PREFIX, limit: 100 });
  const old = blobs.filter((b) => b.url !== live.url).map((b) => b.url);
  if (old.length) await del(old);
  const stamp = data.updatedAt.replace(/[:.]/g, "-");
  await put(`${HISTORY_PREFIX}${stamp}.json`, body, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: true,
  });
  await pruneHistory();
  return data;
}

export type HistoryEntry = { url: string; uploadedAt: string; size: number };

export async function listHistory(): Promise<HistoryEntry[]> {
  if (!isStorageConfigured()) return [];
  const { blobs } = await list({ prefix: HISTORY_PREFIX, limit: 1000 });
  return blobs
    .map((b) => ({ url: b.url, uploadedAt: new Date(b.uploadedAt).toISOString(), size: b.size }))
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function readVersion(url: string) {
  const raw = await readJson(url);
  if (raw === null) throw new Error("Versão não encontrada");
  const parsed = parseContent(raw);
  if (!parsed.success) throw new Error("Esta versão é incompatível com o site atual");
  return parsed.data;
}

async function pruneHistory() {
  const entries = await listHistory();
  const stale = entries.slice(HISTORY_LIMIT).map((e) => e.url);
  if (stale.length) await del(stale);
}

async function findLiveUrl(prefix: string) {
  const { blobs } = await list({ prefix, limit: 100 });
  if (!blobs.length) return null;
  return blobs.reduce((latest, b) => (new Date(b.uploadedAt) > new Date(latest.uploadedAt) ? b : latest)).url;
}

async function readJson(urlOrPathname: string): Promise<unknown | null> {
  const res = await get(urlOrPathname, { access: "public", useCache: false });
  if (!res || res.statusCode !== 200) return null;
  return new Response(res.stream).json();
}

/**
 * Preenche seções e campos ausentes com os valores padrão, para que conteúdos
 * salvos antes de uma atualização do site continuem válidos. Só o primeiro
 * nível de cada seção é mesclado: mídias e listas salvas são mantidas como estão.
 */
function mergeWithDefaults(base: SiteContent, value: unknown): unknown {
  if (!isPlainObject(value)) return value;
  const out: Record<string, unknown> = { ...base };
  for (const [key, v] of Object.entries(value)) {
    const b = (base as Record<string, unknown>)[key];
    out[key] = isPlainObject(b) && isPlainObject(v) ? { ...b, ...v } : v;
  }
  return out;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
