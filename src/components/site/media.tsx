"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Media } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

type Props = {
  media: Media;
  sizes: string;
  className?: string;
  style?: CSSProperties;
  /** Preenche o elemento pai (que precisa ter posição e tamanho definidos). */
  fill?: boolean;
  preload?: boolean;
  /** Carrega mesmo fora da tela (ex.: próximas fotos de um slideshow). */
  eager?: boolean;
  quality?: 75 | 85;
};

/** Imagem ou vídeo com placeholder desfocado e entrada suave ao carregar. */
export function MediaView({ media, sizes, className, style, fill = true, preload, eager, quality }: Props) {
  const [loaded, setLoaded] = useState(false);

  const blur = media.blur ? (
    <span
      aria-hidden
      className={cn(
        "absolute inset-0 scale-110 bg-cover bg-center blur-xl transition-opacity duration-700",
        loaded && "opacity-0",
      )}
      style={{ backgroundImage: `url(${media.blur})` }}
    />
  ) : null;

  if (media.type === "video") {
    return (
      <span className={cn("block overflow-hidden", fill ? "absolute inset-0" : "relative", className)} style={style}>
        {blur}
        <AutoVideo media={media} onReady={() => setLoaded(true)} loaded={loaded} />
      </span>
    );
  }

  return (
    <span className={cn("block overflow-hidden", fill ? "absolute inset-0" : "relative", className)} style={style}>
      {blur}
      <Image
        src={media.url}
        alt={media.alt}
        sizes={sizes}
        quality={quality}
        preload={preload}
        loading={eager && !preload ? "eager" : undefined}
        onLoad={() => setLoaded(true)}
        className={cn(
          "h-full w-full object-cover transition-[opacity,scale] duration-[1.1s] ease-expo",
          loaded ? "scale-100 opacity-100" : "scale-[1.03] opacity-0",
        )}
        {...(fill ? { fill: true } : { width: media.width, height: media.height })}
      />
    </span>
  );
}

/** Vídeo mudo em loop que só toca enquanto está visível. */
function AutoVideo({ media, onReady, loaded }: { media: Media; onReady: () => void; loaded: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.15 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={media.url}
      poster={media.poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={media.alt || undefined}
      onLoadedData={onReady}
      className={cn(
        "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
        loaded ? "opacity-100" : "opacity-0",
      )}
    />
  );
}
