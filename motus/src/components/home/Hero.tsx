"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";

export function Hero({ lang, t }: { lang: Locale; t: Dictionary }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const [allowVideo, setAllowVideo] = useState(false);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // Autoplay the silent loop only when the visitor has not asked for reduced motion or data saving.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // Reading browser preferences (an external system) after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!reduce && !conn?.saveData) setAllowVideo(true);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !allowVideo) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [allowVideo]);

  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else {
      v.pause();
      setPlaying(false);
    }
  }

  const lines = t.hero.title.split(" ");
  const split = Math.ceil(lines.length / 2) - 1;

  return (
    <section ref={sectionRef} aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] items-end overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-0 -z-20 lg:left-[30%]">
        {allowVideo ? (
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            src="/media/motus-loop.mp4"
            poster="/media/film-poster.webp"
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/media/film-poster.webp" alt="" className="h-full w-full object-cover" />
        )}
      </motion.div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/30 lg:bg-gradient-to-r lg:from-obsidian lg:via-obsidian/70 lg:to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-obsidian to-transparent" />
      <div aria-hidden className="hairline-grid absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_top,black,transparent_70%)]" />

      <motion.div style={{ opacity: fade }} className="container-m w-full pb-14 pt-32 sm:pb-20">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="eyebrow flex items-center gap-3 text-glacier"
        >
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.hero.eyebrow}
        </motion.p>
        <h1 id="hero-title" className="mt-6 max-w-[14ch] text-[length:var(--text-mega)] leading-[0.86]">
          {[lines.slice(0, split + 1).join(" "), lines.slice(split + 1).join(" ")].map((line, i) => (
            <span key={i} className="block overflow-hidden pb-[0.04em]">
              <motion.span
                className={i === 1 ? "block text-orange" : "block"}
                initial={{ y: "105%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 1.1, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.55 }}>
          <p className="mt-8 max-w-xl text-xl font-medium sm:text-2xl">{t.hero.lead}</p>
          <p className="mt-3 max-w-xl text-lead text-alpine/70">{t.hero.sub}</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Button href={path(lang, "/pre-order")}>{t.hero.ctaPrimary}</Button>
            <Button href={path(lang, "/#experience")} variant="ghost">
              {t.hero.ctaSecondary}
            </Button>
          </div>
        </motion.div>
      </motion.div>

      {allowVideo && (
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t.hero.pause : t.hero.play}
          className="absolute bottom-6 right-5 grid size-11 place-items-center rounded-full border border-alpine/30 bg-obsidian/40 backdrop-blur sm:right-8"
        >
          {playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
        </button>
      )}
      <div aria-hidden className="absolute bottom-8 left-1/2 hidden h-12 w-px -translate-x-1/2 overflow-hidden bg-alpine/15 md:block">
        <span className="animate-scroll-cue block h-1/2 w-px bg-orange" />
      </div>
    </section>
  );
}
