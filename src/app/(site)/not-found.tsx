import Link from "next/link";

export default function NotFound() {
  return (
    <section data-tone="light" className="flex min-h-svh flex-col justify-center px-[var(--gutter)] py-32">
      <p className="label mb-6 text-fg-muted">( Erro 404 )</p>
      <h1 className="max-w-[14ch] font-serif text-[clamp(2.55rem,8.5vw,8.5rem)] leading-[0.88] tracking-[-0.02em]">
        Este frame ficou <em className="italic">fora de foco.</em>
      </h1>
      <Link href="/" className="label link-line mt-12 self-start pb-0.5">
        ← Voltar ao início
      </Link>
    </section>
  );
}
