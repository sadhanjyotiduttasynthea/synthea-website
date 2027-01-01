"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import type { Dictionary } from "@/i18n/en";

function Line({ text, i, progress }: { text: string; i: number; progress: MotionValue<number> }) {
  const start = 0.15 + i * 0.12;
  const opacity = useTransform(progress, [start, start + 0.18], [0.5, 1]);
  const x = useTransform(progress, [0, 1], [i % 2 ? 40 : -40, i % 2 ? -20 : 20]);
  return (
    <motion.span style={{ opacity, x }} className="block">
      {text}
    </motion.span>
  );
}

/** "Made for motion" statement — lines light up and drift as you scroll. */
export function Manifesto({ t }: { t: Dictionary }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return (
    <section ref={ref} aria-labelledby="manifesto-title" className="overflow-hidden py-28 sm:py-40">
      <div className="container-m">
        <p className="eyebrow flex items-center gap-3 text-glacier">
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.manifesto.label}
        </p>
        <h2 id="manifesto-title" className="mt-8 text-[length:var(--text-h1)] leading-[0.92]">
          {t.manifesto.lines.map((l, i) => (
            <Line key={l} text={l} i={i} progress={scrollYProgress} />
          ))}
        </h2>
        <p className="mt-10 max-w-2xl text-lead text-alpine/70">{t.manifesto.text}</p>
      </div>
    </section>
  );
}
