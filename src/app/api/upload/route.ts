import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/auth/session";

/**
 * Gera tokens de upload direto do navegador para o Vercel Blob.
 * Só a administradora logada recebe um token.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await isAdmin())) throw new Error("Não autorizado");
        if (!/^(media|posters)\//.test(pathname)) throw new Error("Caminho inválido");
        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
            "image/gif",
            "video/mp4",
            "video/webm",
            "video/quicktime",
          ],
          maximumSizeInBytes: 250 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha no upload";
    return Response.json({ error: message }, { status: message === "Não autorizado" ? 401 : 400 });
  }
}
