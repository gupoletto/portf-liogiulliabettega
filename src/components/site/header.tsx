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
};

export function Header({ name, role, location, timezone, logo, nav, socials }: Props) {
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
        className="fixed inset-x-0 top-0 z-50 px-[var(--gutter)] py-5 text-white mix-blend-difference"
        style={{ viewTransitionName: "site-header" }}
        animate={{ y: hidden && !open ? "-110%" : "0%" }}
        transition={{ duration: 0.6, ease: EXPO }}
      >
        <div className="grid grid-cols-2 items-center md:grid-cols-12">
          <Link
            href="/"
            transitionTypes={pathname === "/" ? undefined : ["nav-back"]}
            onClick={goTo("/#topo")}
            className="text-[0.78rem] font-medium uppercase tracking-[0.32em] md:col-span-4"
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
              <Link key={item.href} href={item.href} onClick={goTo(item.href)} className="label link-line pb-0.5">
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            className="label justify-self-end md:hidden"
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
            className="fixed inset-0 z-40 flex flex-col justify-between bg-ink px-[var(--gutter)] pb-8 pt-28 text-paper md:hidden"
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
                    <Link href={item.href} onClick={goTo(item.href)} className="flex items-baseline gap-4 py-1">
                      <span className="label text-paper/50">0{i + 1}</span>
                      <span className="font-serif text-[15vw] leading-[0.95]">{item.label}</span>
                    </Link>
                  </motion.div>
                </div>
              ))}
            </nav>
            <motion.div
              className="flex flex-wrap gap-x-6 gap-y-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.5 } }}
              exit={{ opacity: 0 }}
            >
              {socials.map((s) => (
                <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="label">
                  {s.label} ↗
                </a>
              ))}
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
