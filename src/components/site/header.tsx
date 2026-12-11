"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useLenis } from "lenis/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Media, SocialLink } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { EXPO, QUART } from "./motion";

type NavItem = { href: string; label: string };

type Props = {
  name: string;
  role: string;
  location: string;
  timezone: string;
  logo: Media | null;
  nav: NavItem[];
  socials: SocialLink[];
  /** Link direto de contato (WhatsApp), em destaque no menu do celular */
  contactHref: string | null;
};

export function Header({ name, role, location, timezone, logo, nav, socials, contactHref }: Props) {
  const pathname = usePathname();
  const lenis = useLenis();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  // o menu fica aberto apenas na página em que foi aberto
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (current > 200 && current > previous + 2) setHidden(true);
    else if (current < previous - 2) setHidden(false);
  });

  // trava o scroll com o menu aberto (sem interferir no preloader)
  const lockedByMenu = useRef(false);
  useEffect(() => {
    if (!lenis) return;
    if (open) {
      lenis.stop();
      lockedByMenu.current = true;
    } else if (lockedByMenu.current) {
      lenis.start();
      lockedByMenu.current = false;
    }
  }, [open, lenis]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /** Na home, rola suavemente até a seção em vez de navegar. */
  const goTo = (href: string) => (e: MouseEvent) => {
    const hash = href.split("#")[1];
    if (pathname !== "/" || !hash || !lenis) return;
    const target = document.getElementById(hash);
    if (!target) return;
    e.preventDefault();
    setOpen(false);
    lenis.scrollTo(target, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
  };

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50 px-[var(--gutter)] pb-2 pt-[max(0.5rem,var(--safe-top))] text-paper mix-blend-difference md:py-5"
        style={{ viewTransitionName: "site-header" }}
        animate={{ y: hidden && !open ? "-110%" : "0%" }}
        transition={{ duration: 0.6, ease: EXPO }}
      >
        <div className="grid grid-cols-2 items-center md:grid-cols-12">
          <Link
            href="/"
            transitionTypes={pathname === "/" ? undefined : ["nav-back"]}
            onClick={goTo("/#topo")}
            className="-my-1 flex min-h-11 items-center self-center text-[0.78rem] font-medium uppercase tracking-[0.32em] md:col-span-4 md:pointer-fine:min-h-0"
            aria-label={`${name} — início`}
          >
            {logo ? (
              <Image src={logo.url} alt={name} width={logo.width} height={logo.height} className="h-6 w-auto" />
            ) : (
              name
            )}
          </Link>

          <p className="label hidden md:col-span-3 md:block">
            {role} — <Clock timezone={timezone} location={location} />
          </p>

          <nav className="hidden justify-end gap-7 md:col-span-5 md:flex" aria-label="Principal">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={goTo(item.href)}
                className="label link-line pb-0.5 pointer-coarse:-my-3 pointer-coarse:py-3"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            className="label -mr-3 flex min-h-11 min-w-11 items-center justify-center justify-self-end px-3 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? "Fechar" : "Menu"}
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col justify-between bg-ink px-[var(--gutter)] pb-[calc(1.5rem+var(--safe-bottom))] pt-[calc(6rem+var(--safe-top))] text-paper md:hidden"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.8, ease: QUART }}
          >
            <nav aria-label="Menu" className="flex flex-col gap-1">
              {nav.map((item, i) => (
                <div key={item.href} className="overflow-hidden">
                  <motion.div
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "110%" }}
                    transition={{ duration: 0.9, ease: EXPO, delay: 0.15 + i * 0.06 }}
                  >
                    <Link
                      href={item.href}
                      onClick={goTo(item.href)}
                      className="flex items-baseline gap-4 py-1 transition-opacity active:opacity-50"
                    >
                      <span className="label text-paper/50">0{i + 1}</span>
                      <span className="font-serif text-[min(12.75vw,3.82rem)] leading-[0.95]">{item.label}</span>
                    </Link>
                  </motion.div>
                </div>
              ))}
            </nav>
            <motion.div
              className="flex flex-col gap-5"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.45, duration: 0.6, ease: EXPO } }}
              exit={{ opacity: 0 }}
            >
              {contactHref && (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-full bg-paper px-6 py-4 text-ink transition-transform active:scale-[0.98]"
                >
                  <span className="font-serif text-xl">Chamar no WhatsApp</span>
                  <span aria-hidden>↗</span>
                </a>
              )}
              <div className="flex flex-wrap gap-2">
                {socials.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="label rounded-full border border-paper/20 px-4 py-3 active:bg-paper/10"
                  >
                    {s.label} ↗
                  </a>
                ))}
              </div>
              <p className="label text-paper/50">
                {role} — <Clock timezone={timezone} location={location} />
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Hora local da cidade, atualizada a cada minuto (só no navegador). */
export function Clock({ timezone, location, className }: { timezone: string; location: string; className?: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    let format: Intl.DateTimeFormat;
    try {
      format = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: timezone });
    } catch {
      format = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }
    const tick = () => setTime(format.format(new Date()));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, [timezone]);

  return (
    <span className={cn("tabular-nums", className)}>
      {location.split(",")[0]} {time ?? "--:--"}
    </span>
  );
}
