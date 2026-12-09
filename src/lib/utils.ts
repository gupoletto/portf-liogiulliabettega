export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Remove a marcação de itálico (*texto*) para usos em texto puro. */
export function plain(text: string) {
  return text.replace(/\*(.+?)\*/g, "$1");
}

/** Separa "*itálico*" em trechos, preservando a ordem. */
export function richParts(text: string): { text: string; italic: boolean }[] {
  return text
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("*") && part.endsWith("*") && part.length > 2
        ? { text: part.slice(1, -1), italic: true }
        : { text: part, italic: false },
    );
}

export function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function slugify(text: string) {
  return plain(text)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function pad(n: number, size = 2) {
  return String(n).padStart(size, "0");
}

export function whatsappLink(number: string, message?: string) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function isExternal(url: string) {
  return /^https?:\/\//.test(url);
}
