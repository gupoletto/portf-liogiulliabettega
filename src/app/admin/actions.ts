"use server";

import { del, list } from "@vercel/blob";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkCredentials,
  createSession,
  destroySession,
  isAdmin,
  isAuthConfigured,
  requireAdmin,
} from "@/lib/auth/session";
import { contentSchema, findDuplicateSlug, type SiteContent } from "@/lib/content/schema";
import {
  CONTENT_TAG,
  isHistoryPath,
  isStorageConfigured,
  listHistory,
  readContent,
  readVersion,
  writeContent,
} from "@/lib/content/store";
import { isBlobUrl, parseMediaPathname, type LibraryItem } from "@/lib/media";

/* ---------------- Login ---------------- */

const attempts = new Map<string, { count: number; since: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export type LoginState = { error?: string; email?: string };

export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  if (!isAuthConfigured()) {
    return { error: "O login ainda não foi configurado. Defina ADMIN_EMAIL, ADMIN_PASSWORD_HASH e SESSION_SECRET na Vercel." };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && now - entry.since < WINDOW_MS && entry.count >= MAX_ATTEMPTS) {
    return { error: "Muitas tentativas. Aguarde alguns minutos e tente de novo.", email: String(formData.get("email") ?? "") };
  }

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!(await checkCredentials(email, password))) {
    const fresh = !entry || now - entry.since >= WINDOW_MS;
    attempts.set(ip, { count: fresh ? 1 : entry.count + 1, since: fresh ? now : entry.since });
    await new Promise((r) => setTimeout(r, 600));
    return { error: "E-mail ou senha incorretos.", email };
  }

  attempts.delete(ip);
  await createSession();
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

/* ---------------- Conteúdo ---------------- */

export type SaveResult = { ok: true; content: SiteContent } | { ok: false; error: string };

export async function saveContentAction(input: unknown): Promise<SaveResult> {
  await requireAdmin();
  if (!isStorageConfigured()) {
    return { ok: false, error: "O armazenamento (Vercel Blob) ainda não foi conectado ao projeto." };
  }

  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `Verifique o campo “${issue.path.join(" › ")}”: ${issue.message}` };
  }
  const duplicate = findDuplicateSlug(parsed.data.projects);
  if (duplicate) {
    return { ok: false, error: `Dois projetos usam o mesmo endereço (“${duplicate}”). Altere um deles.` };
  }

  try {
    const saved = await writeContent(parsed.data);
    updateTag(CONTENT_TAG);
    return { ok: true, content: saved };
  } catch (error) {
    console.error("[admin] falha ao salvar", error);
    return { ok: false, error: "Não foi possível salvar agora. Tente novamente em instantes." };
  }
}

/**
 * Salva a nova ordem das fotos do Arquivo, arrastadas direto no site pela admin.
 * Só aceita uma reordenação exata das fotos atuais (nada é adicionado nem removido).
 */
export async function saveArchiveOrderAction(ids: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await isAdmin())) return { ok: false, error: "Sua sessão expirou. Entre de novo no painel." };
  if (!isStorageConfigured()) return { ok: false, error: "O armazenamento não está conectado." };

  const { content, error } = await readContent();
  if (error) return { ok: false, error: "Não foi possível ler o conteúdo salvo." };
  const byId = new Map(content.archive.images.map((m) => [m.id, m]));
  const valid =
    Array.isArray(ids) &&
    ids.length === byId.size &&
    new Set(ids).size === ids.length &&
    ids.every((id) => typeof id === "string" && byId.has(id));
  if (!valid) return { ok: false, error: "As fotos mudaram em outro lugar. Recarregue a página e tente de novo." };

  try {
    await writeContent({ ...content, archive: { ...content.archive, images: ids.map((id) => byId.get(id)!) } });
    updateTag(CONTENT_TAG);
    return { ok: true };
  } catch (err) {
    console.error("[admin] falha ao salvar a ordem", err);
    return { ok: false, error: "Não foi possível salvar a nova ordem agora." };
  }
}

export async function listHistoryAction() {
  await requireAdmin();
  return listHistory();
}

export async function loadVersionAction(url: string): Promise<SaveResult> {
  await requireAdmin();
  if (!isBlobUrl(url) || !isHistoryPath(new URL(url).pathname)) return { ok: false, error: "Versão inválida." };
  try {
    return { ok: true, content: await readVersion(url) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Não foi possível abrir esta versão." };
  }
}

/* ---------------- Biblioteca de mídia ---------------- */

export async function listMediaAction(): Promise<LibraryItem[]> {
  await requireAdmin();
  if (!isStorageConfigured()) return [];
  const items: LibraryItem[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "media/", limit: 1000, cursor });
    for (const blob of page.blobs) {
      const info = parseMediaPathname(blob.pathname);
      if (!info) continue;
      items.push({
        url: blob.url,
        pathname: blob.pathname,
        size: blob.size,
        uploadedAt: new Date(blob.uploadedAt).toISOString(),
        ...info,
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return items.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function deleteMediaAction(urls: string[]) {
  await requireAdmin();
  // só arquivos de mídia; o conteúdo do site e o histórico nunca são apagados por aqui
  const valid = urls.filter((url) => isBlobUrl(url, "media/", "posters/"));
  if (valid.length) await del(valid);
  return { ok: true as const };
}
