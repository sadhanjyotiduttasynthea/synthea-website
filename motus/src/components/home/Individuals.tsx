"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Picture } from "@/components/ui/Picture";
import { Button } from "@/components/ui/Button";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";

export function Individuals({ lang, t }: { lang: Locale; t: Dictionary }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  return (
    <section ref={ref} aria-labelledby="individuals-title" className="py-24 sm:py-32">
      <div className="container-m grid items-center gap-12 lg:grid-cols-12">
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl lg:col-span-6">
          <motion.div style={{ y }} className="absolute inset-[-12%_0]">
            <Picture name="backpack-product-reveal" alt="" sizes="(min-width: 1024px) 50vw, 100vw" className="object-[40%_50%]" />
          </motion.div>
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <p className="eyebrow flex items-center gap-3 text-glacier">
            <span aria-hidden className="h-px w-10 bg-orange" /> {t.individuals.label}
          </p>
          <h2 id="individuals-title" className="mt-6 text-[length:var(--text-h2)]">
            {t.individuals.title}
          </h2>
          <p className="mt-6 text-lead text-alpine/75">{t.individuals.text}</p>
          <ul className="mt-8 space-y-3">
            {t.individuals.points.map((p) => (
              <li key={p} className="flex items-center gap-4 border-b border-alpine/10 pb-3 text-lg">
                <span aria-hidden className="size-1.5 rotate-45 bg-orange" />
                {p}
              </li>
            ))}
          </ul>
          <Button href={path(lang, "/pre-order")} className="mt-10">
            {t.individuals.cta}
          </Button>
        </div>
      </div>
    </section>
  );
}
