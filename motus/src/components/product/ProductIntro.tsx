"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Picture } from "@/components/ui/Picture";
import { Button } from "@/components/ui/Button";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";

/** Product introduction: studio image with scroll-driven zoom, benefits grid and CTAs. */
export function ProductIntro({ lang, t, showDetailsLink = true, headingLevel = "h2" }: { lang: Locale; t: Dictionary; showDetailsLink?: boolean; headingLevel?: "h1" | "h2" }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5], [1.15, 1]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-1.5, 1.5]);
  const H = headingLevel;
  const FH = headingLevel === "h1" ? "h2" : "h3";
  return (
    <section ref={ref} id="product" aria-labelledby="product-title" className="relative overflow-hidden bg-graphite">
      <div className="grid lg:grid-cols-2">
        <div className="relative min-h-[60svh] overflow-hidden lg:min-h-[100svh]">
          <motion.div style={{ scale, rotate }} className="absolute inset-0">
            <Picture name="engineered-precision" alt={t.product.name} sizes="(min-width: 1024px) 50vw, 100vw" className="object-[50%_40%]" />
          </motion.div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-graphite via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-graphite" />
        </div>
        <div className="container-m flex flex-col justify-center py-16 lg:py-24 lg:pl-16">
          <p className="eyebrow flex items-center gap-3 text-glacier">
            <span aria-hidden className="h-px w-10 bg-orange" /> {t.product.label}
          </p>
          <H id="product-title" className="font-display mt-6 text-[length:var(--text-h2)] leading-[0.92]">
            {t.product.name}
          </H>
          <p className="mt-6 max-w-xl text-lead text-alpine/75">{t.product.intro}</p>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-alpine/10 bg-alpine/10 sm:grid-cols-2">
            {t.product.features.map((f, i) => (
              <motion.li
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: i * 0.08 }}
                className="bg-graphite p-6"
              >
                <span className="font-mono text-xs text-orange">{String(i + 1).padStart(2, "0")}</span>
                <FH className="mt-3 text-lg font-semibold normal-case [font-family:var(--font-body)] tracking-normal">{f.title}</FH>
                <p className="mt-2 text-sm leading-relaxed text-alpine/65">{f.text}</p>
              </motion.li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button href={path(lang, "/pre-order")}>{t.product.cta}</Button>
            {showDetailsLink ? (
              <Button href={path(lang, "/products/portable-coffee-tea-maker")} variant="ghost">
                {t.product.details}
              </Button>
            ) : (
              <Button href={path(lang, "/waitlist")} variant="ghost">
                {t.product.waitlist}
              </Button>
            )}
          </div>
          <p className="mt-6 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-mist">{t.product.availability}</p>
        </div>
      </div>
    </section>
  );
}
