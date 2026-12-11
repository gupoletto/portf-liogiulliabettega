"use client";

import type { Fact, Media } from "@/lib/content/schema";
import { paragraphs } from "@/lib/utils";
import { ClipReveal, FadeIn, ParallaxMedia, RevealText } from "./motion";

type Props = {
  title: string;
  headline: string;
  text: string;
  portrait: Media | null;
  facts: Fact[];
  name: string;
};

export function About({ title, headline, text, portrait, facts, name }: Props) {
  return (
    <section
      id="sobre"
      data-tone="light"
      className="relative grid gap-y-12 px-[var(--gutter)] py-[12vh] md:grid-cols-12 md:gap-x-[var(--gutter)] md:gap-y-14 md:py-[20vh]"
    >
      <div className="md:col-span-5">
        <div className="md:sticky md:top-[14vh]">
          <p className="label mb-6 text-fg-muted">( {title} )</p>
          {portrait && (
            <ClipReveal>
              <figure>
                <div
                  className="relative w-full overflow-hidden bg-line"
                  style={{ aspectRatio: `${Math.min(portrait.width / portrait.height, 0.9)}` }}
                >
                  <ParallaxMedia media={portrait} sizes="(max-width: 768px) 100vw, 40vw" amount={7} />
                </div>
                <figcaption className="label mt-3 text-fg-muted">{name}</figcaption>
              </figure>
            </ClipReveal>
          )}
        </div>
      </div>

      <div className="md:col-span-6 md:col-start-7 md:pt-[10vh]">
        <RevealText
          as="h2"
          text={headline}
          stagger={0.035}
          className="font-serif text-[clamp(2.04rem,3.91vw,4.08rem)] leading-[0.98] tracking-[-0.01em]"
        />

        <div className="mt-14 space-y-6 text-[0.98rem] leading-[1.75] text-fg-muted md:max-w-[36rem]">
          {paragraphs(text).map((p, i) => (
            <FadeIn key={i} as="p" delay={i * 0.08}>
              {p}
            </FadeIn>
          ))}
        </div>

        {facts.length > 0 && (
          <dl className="mt-16 border-t border-line">
            {facts.map((fact, i) => (
              <FadeIn
                key={fact.id}
                delay={i * 0.06}
                className="grid grid-cols-[7rem_1fr] gap-6 border-b border-line py-5 md:grid-cols-[10rem_1fr]"
              >
                <dt className="label pt-1 text-fg-muted">{fact.label}</dt>
                <dd className="text-[0.98rem]">{fact.value}</dd>
              </FadeIn>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
