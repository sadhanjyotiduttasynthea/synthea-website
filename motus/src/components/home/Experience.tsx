"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Picture } from "@/components/ui/Picture";
import type { Dictionary } from "@/i18n/en";
import { cn } from "@/lib/cn";

type Item = Dictionary["experience"]["items"][number];

function Panel({ item, index, total }: { item: Item; index: number; total: number }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.12, 1.02, 1.08]);
  const right = index % 2 === 1;
  return (
    <article ref={ref} aria-labelledby={`exp-${item.id}`} className="relative isolate flex min-h-[88svh] items-end overflow-hidden">
      <motion.div style={{ y, scale }} className="absolute inset-[-8%_0] -z-20">
        <Picture name={item.image} alt={item.alt} />
      </motion.div>
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 -z-10",
          right ? "bg-gradient-to-l from-obsidian/90 via-obsidian/35 to-transparent" : "bg-gradient-to-r from-obsidian/90 via-obsidian/35 to-transparent",
        )}
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-obsidian to-transparent" />
      <div className={cn("container-m flex w-full pb-14 sm:pb-20", right && "justify-end")}>
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -20% 0px" }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-xl"
        >
          <p className="font-mono text-xs tracking-[0.22em] text-glacier">
            <span className="text-orange">{String(index + 1).padStart(2, "0")}</span> / {String(total).padStart(2, "0")} — {item.kicker.toUpperCase()}
          </p>
          <h3 id={`exp-${item.id}`} className="font-display mt-4 text-[length:var(--text-h2)] leading-[0.92]">
            {item.title}
          </h3>
          <p className="mt-5 max-w-md text-lead text-alpine/80">{item.text}</p>
        </motion.div>
      </div>
    </article>
  );
}

export function Experience({ t }: { t: Dictionary }) {
  const items = t.experience.items;
  return (
    <section id="experience" aria-labelledby="experience-title" className="relative">
      <div className="container-m pb-14 pt-24 sm:pt-32">
        <p className="eyebrow flex items-center gap-3 text-glacier">
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.experience.label}
        </p>
        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2 id="experience-title" className="text-[length:var(--text-h1)] lg:col-span-8">
            {t.experience.title}
          </h2>
          <p className="text-lead text-alpine/70 lg:col-span-4">{t.experience.intro}</p>
        </div>
      </div>
      {items.map((item, i) => (
        <Panel key={item.id} item={item} index={i} total={items.length} />
      ))}
    </section>
  );
}
