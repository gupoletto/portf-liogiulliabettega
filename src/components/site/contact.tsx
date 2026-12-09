"use client";

import { motion, useInView } from "motion/react";
import { useLenis } from "lenis/react";
import { useRef, useSyncExternalStore } from "react";
import type { SocialLink } from "@/lib/content/schema";
import { whatsappLink } from "@/lib/utils";
import { Clock } from "./header";
import { EXPO, FadeIn, Magnetic, RevealText } from "./motion";

type Props = {
  title: string;
  text: string;
  email: string;
  whatsapp: string;
  whatsappMessage: string;
  socials: SocialLink[];
  name: string;
  location: string;
  timezone: string;
};

export function Contact({ title, text, email, whatsapp, whatsappMessage, socials, name, location, timezone }: Props) {
  const lenis = useLenis();
  const markRef = useRef<HTMLDivElement>(null);
  const markInView = useInView(markRef, { once: true, margin: "0px 0px -5% 0px" });
  const wa = whatsappLink(whatsapp, whatsappMessage);
  const year = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => null,
  );

  return (
    <footer id="contato" data-tone="dark" className="relative overflow-hidden px-[var(--gutter)] pb-[calc(1rem+var(--safe-bottom))] pt-[14vh] md:pb-6 md:pt-[22vh]">
      <p className="label mb-8 text-fg-muted">( Contato )</p>
      <RevealText
        as="h2"
        text={title}
        stagger={0.05}
        className="max-w-[15ch] font-serif text-[clamp(3rem,8.4vw,9rem)] leading-[0.9] tracking-[-0.02em]"
      />

      <div className="mt-14 grid gap-12 md:grid-cols-12">
        <FadeIn as="p" className="max-w-sm text-[1.05rem] leading-relaxed text-fg-muted md:col-span-4">
          {text}
        </FadeIn>

        <div className="flex flex-col gap-8 md:col-span-7 md:col-start-6">
          <div className="flex flex-wrap items-center gap-4">
            {wa && (
              <Magnetic strength={0.25} className="w-full sm:w-auto">
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="Conversar"
                  className="group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-full bg-paper px-7 py-5 text-ink transition-transform active:scale-[0.98] sm:inline-flex sm:w-auto sm:justify-start sm:px-8"
                >
                  <span className="absolute inset-0 translate-y-full rounded-full bg-safelight transition-transform duration-700 ease-expo group-hover:translate-y-0" />
                  <span className="relative font-serif text-2xl transition-colors duration-500 group-hover:text-white">
                    Chamar no WhatsApp
                  </span>
                  <span className="relative transition-[color,rotate] duration-500 group-hover:rotate-45 group-hover:text-white">↗</span>
                </a>
              </Magnetic>
            )}
            {email && (
              <a href={`mailto:${email}`} className="link-line break-all py-2 font-serif text-2xl md:text-3xl">
                {email}
              </a>
            )}
          </div>

          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {socials.map((s) => (
                <li key={s.id}>
                  <Magnetic strength={0.35}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="label group inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 py-3 transition-colors duration-500 hover:border-fg hover:bg-fg hover:text-bg active:bg-fg active:text-bg"
                    >
                      {s.label}
                      <span className="transition-transform duration-500 group-hover:rotate-45">↗</span>
                    </a>
                  </Magnetic>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Assinatura gigante */}
      <div ref={markRef} aria-hidden className="mt-[12vh] select-none overflow-hidden md:mt-[18vh]">
        <div className="flex justify-between font-serif text-[15.5vw] leading-[0.78] tracking-[-0.03em]">
          {Array.from(name).map((char, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={{ y: "100%" }}
              animate={markInView ? { y: "0%" } : undefined}
              transition={{ duration: 1.2, ease: EXPO, delay: i * 0.035 }}
            >
              {char === " " ? " " : char}
            </motion.span>
          ))}
        </div>
      </div>

      <div className="label mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-fg-muted md:grid-cols-3">
        <span>
          © {year} {name}
        </span>
        <Clock timezone={timezone} location={location} className="hidden text-center md:block" />
        <button
          type="button"
          onClick={() => lenis?.scrollTo(0, { duration: 2.2 })}
          className="link-line -my-3 justify-self-end py-3"
        >
          Voltar ao topo ↑
        </button>
      </div>
    </footer>
  );
}
