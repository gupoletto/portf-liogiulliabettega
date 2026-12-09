import { Suspense } from "react";
import { Editor } from "@/components/admin/editor";
import { requireAdmin } from "@/lib/auth/session";
import { isStorageConfigured, readContent } from "@/lib/content/store";

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminEditor searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminEditor({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await requireAdmin();
  const [{ content, source, error }, params] = await Promise.all([readContent(), searchParams]);
  const project = typeof params.projeto === "string" ? params.projeto : undefined;

  return (
    <Editor
      initial={content}
      storageReady={isStorageConfigured()}
      usingDefaults={source === "default"}
      loadError={error}
      initialProject={project}
    />
  );
}

function AdminLoading() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <p className="label animate-pulse text-ink/50">Abrindo o painel…</p>
    </div>
  );
}
