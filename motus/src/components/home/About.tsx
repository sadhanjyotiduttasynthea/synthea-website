import { Picture } from "@/components/ui/Picture";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import type { Dictionary } from "@/i18n/en";
import { site } from "@/content/site";

export function About({ t }: { t: Dictionary }) {
  return (
    <section id="about" aria-labelledby="about-title" className="relative isolate overflow-hidden py-28 sm:py-40">
      <div className="absolute inset-0 -z-20 opacity-40">
        <Picture name="yacht-ritual" alt="" />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-obsidian via-obsidian/90 to-obsidian/60" />
      <div className="container-m">
        <p className="eyebrow flex items-center gap-3 text-glacier">
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.about.label}
        </p>
        <h2 id="about-title" className="mt-6 text-[length:var(--text-h2)]">
          {t.about.title}
        </h2>
        <Reveal>
          <blockquote className="mt-10 max-w-4xl text-[clamp(1.4rem,1rem+1.6vw,2.4rem)] font-medium leading-snug">
            “{t.about.quote}”
          </blockquote>
          <p className="mt-8 max-w-2xl text-lead text-alpine/70">{t.about.text}</p>
          <Button href={site.parent.url} variant="ghost" icon="out" external className="mt-10">
            {t.about.link}
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
