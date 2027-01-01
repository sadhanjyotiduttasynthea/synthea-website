"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Picture } from "@/components/ui/Picture";
import type { Product } from "@/content/products";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import { cn } from "@/lib/cn";

/** Gallery with a large stage and thumbnail selector (keyboard accessible). */
export function ProductGallery({ product, lang, t }: { product: Product; lang: Locale; t: Dictionary }) {
  const [i, setI] = useState(0);
  const current = product.gallery[i];
  return (
    <section aria-labelledby="gallery-title" className="theme-light py-24 sm:py-32">
      <div className="container-m">
        <p className="eyebrow flex items-center gap-3 text-muted">
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.product.galleryLabel}
        </p>
        <h2 id="gallery-title" className="mt-6 text-[length:var(--text-h2)]">
          {t.product.galleryTitle}
        </h2>
        <div className="relative mt-12 aspect-[16/9] overflow-hidden rounded-3xl bg-obsidian">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={current.image}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <Picture name={current.image} alt={current.alt[lang]} sizes="(min-width: 1440px) 1340px, 100vw" />
            </motion.div>
          </AnimatePresence>
          <p className="absolute bottom-4 left-4 rounded-full bg-obsidian/60 px-3 py-1 font-mono text-[0.7rem] text-alpine backdrop-blur">
            {String(i + 1).padStart(2, "0")} / {String(product.gallery.length).padStart(2, "0")}
          </p>
        </div>
        <ul className="mt-4 grid grid-cols-5 gap-2 sm:gap-4" aria-label={t.product.galleryLabel}>
          {product.gallery.map((g, k) => (
            <li key={g.image}>
              <button
                type="button"
                onClick={() => setI(k)}
                aria-label={g.alt[lang]}
                aria-pressed={k === i}
                className={cn(
                  "block aspect-[16/10] w-full overflow-hidden rounded-xl border-2 transition-all",
                  k === i ? "border-orange" : "border-transparent opacity-60 hover:opacity-100",
                )}
              >
                <Picture name={g.image} alt="" sizes="20vw" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
