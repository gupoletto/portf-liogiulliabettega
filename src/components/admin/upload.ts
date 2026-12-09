"use client";

import { upload } from "@vercel/blob/client";
import type { Media } from "@/lib/content/schema";
import { buildMediaPathname, type LibraryItem } from "@/lib/media";

const MAX_SIDE = 2560;
const MAX_BYTES_UNTOUCHED = 4 * 1024 * 1024;
const WEB_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

// sem HEIC na lista: assim o iPhone converte as fotos para JPG ao enviar
export const ACCEPT = [...WEB_IMAGE_TYPES, ...VIDEO_TYPES].join(",");

type Progress = (percent: number) => void;

/** Prepara (redimensiona, gera placeholder) e envia um arquivo para o Blob. */
export async function uploadMedia(file: File, onProgress: Progress): Promise<Media> {
  if (file.type.startsWith("video/")) return uploadVideo(file, onProgress);
  if (file.type.startsWith("image/")) return uploadImage(file, onProgress);
  throw new Error("Formato não suportado. Envie imagens (JPG, PNG, WebP) ou vídeos (MP4, WebM).");
}

async function uploadImage(file: File, onProgress: Progress): Promise<Media> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Não consegui ler esta imagem. Exporte como JPG ou PNG e tente de novo.");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const keepOriginal =
    file.type === "image/gif" ||
    (scale === 1 && file.size <= MAX_BYTES_UNTOUCHED && WEB_IMAGE_TYPES.includes(file.type));

  let body: Blob = file;
  let ext = file.name.split(".").pop() || "jpg";
  if (!keepOriginal) {
    const canvas = drawToCanvas(bitmap, width, height);
    body = await canvasToBlob(canvas, "image/webp", 0.88);
    if (body.type !== "image/webp") body = await canvasToBlob(canvas, "image/jpeg", 0.9);
    ext = body.type === "image/webp" ? "webp" : "jpg";
  }
  const blur = makeBlur(bitmap);
  bitmap.close();

  const result = await upload(buildMediaPathname(file.name, width, height, ext), body, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: body.type || file.type,
    multipart: body.size > 20 * 1024 * 1024,
    onUploadProgress: ({ percentage }) => onProgress(percentage),
  });

  return { id: crypto.randomUUID(), type: "image", url: result.url, width, height, alt: "", blur };
}

async function uploadVideo(file: File, onProgress: Progress): Promise<Media> {
  if (!VIDEO_TYPES.includes(file.type)) throw new Error("Envie vídeos em MP4 ou WebM.");
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = objectUrl;
    await once(video, "loadeddata");
    const { videoWidth: width, videoHeight: height } = video;
    if (!width || !height) throw new Error("Não consegui ler este vídeo. Tente exportar em MP4 (H.264).");

    video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    await once(video, "seeked");
    const scale = Math.min(1, 1600 / Math.max(width, height));
    const canvas = drawToCanvas(video, Math.round(width * scale), Math.round(height * scale));
    const posterBlob = await canvasToBlob(canvas, "image/jpeg", 0.85);
    const blur = makeBlur(video, width, height);

    const posterPath = buildMediaPathname(file.name, canvas.width, canvas.height, "jpg").replace(/^media\//, "posters/");
    const poster = await upload(posterPath, posterBlob, {
      access: "public",
      handleUploadUrl: "/api/upload",
      contentType: "image/jpeg",
    });
    const ext = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
    const result = await upload(buildMediaPathname(file.name, width, height, ext), file, {
      access: "public",
      handleUploadUrl: "/api/upload",
      contentType: file.type,
      multipart: file.size > 20 * 1024 * 1024,
      onUploadProgress: ({ percentage }) => onProgress(percentage),
    });

    return { id: crypto.randomUUID(), type: "video", url: result.url, width, height, alt: "", blur, poster: poster.url };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function mediaFromLibrary(item: LibraryItem): Media {
  return { id: crypto.randomUUID(), type: item.type, url: item.url, width: item.width, height: item.height, alt: "" };
}

function drawToCanvas(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu processar a imagem.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

function makeBlur(source: ImageBitmap | HTMLVideoElement, w?: number, h?: number) {
  const sw = w ?? (source as ImageBitmap).width;
  const sh = h ?? (source as ImageBitmap).height;
  const scale = 16 / Math.max(sw, sh);
  const canvas = drawToCanvas(source, Math.max(1, Math.round(sw * scale)), Math.max(1, Math.round(sh * scale)));
  return canvas.toDataURL("image/jpeg", 0.5);
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao converter a imagem."))), type, quality),
  );
}

function once(el: HTMLMediaElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const onError = () => reject(new Error("Não consegui ler este vídeo. Tente exportar em MP4 (H.264)."));
    el.addEventListener(event, () => resolve(), { once: true });
    el.addEventListener("error", onError, { once: true });
  });
}
