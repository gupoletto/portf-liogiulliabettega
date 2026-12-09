/**
 * Convenções de arquivos de mídia no Vercel Blob.
 * As dimensões vão no próprio nome do arquivo (`foto__1600x2400.webp`),
 * assim a biblioteca não precisa de um banco de dados.
 */

export type LibraryItem = {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: string;
  type: "image" | "video";
  width: number;
  height: number;
  name: string;
};

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)$/i;

export function buildMediaPathname(name: string, width: number, height: number, ext: string) {
  const base =
    name
      .replace(/\.[^.]+$/, "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "arquivo";
  return `media/${base}__${Math.round(width)}x${Math.round(height)}.${ext.toLowerCase()}`;
}

export function parseMediaPathname(pathname: string): Pick<LibraryItem, "type" | "width" | "height" | "name"> | null {
  const match = pathname.match(/^media\/(.+?)__(\d+)x(\d+)(?:-[A-Za-z0-9]+)?\.([a-z0-9]+)$/i);
  if (!match) return null;
  const [, name, w, h] = match;
  return {
    name,
    width: Number(w),
    height: Number(h),
    type: VIDEO_EXT.test(pathname) ? "video" : "image",
  };
}

/** URL do Vercel Blob, opcionalmente restrita a uma pasta (ex.: "media/"). */
export function isBlobUrl(url: string, ...folders: string[]) {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== "https:" || !hostname.endsWith(".public.blob.vercel-storage.com")) return false;
    return folders.length === 0 || folders.some((folder) => pathname.startsWith(`/${folder}`));
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
