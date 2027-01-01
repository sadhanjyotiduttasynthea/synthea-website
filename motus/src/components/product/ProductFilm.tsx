import type { Dictionary } from "@/i18n/en";

/** Product film with native, accessible controls. Sound only starts when the visitor presses play. */
export function ProductFilm({ t }: { t: Dictionary }) {
  return (
    <section aria-labelledby="film-title" className="bg-obsidian py-24 sm:py-32">
      <div className="container-m">
        <p className="eyebrow flex items-center gap-3 text-glacier">
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.product.filmLabel}
        </p>
        <h2 id="film-title" className="mt-6 text-[length:var(--text-h2)]">
          {t.product.filmTitle}
        </h2>
        <div className="relative mt-12 overflow-hidden rounded-3xl border border-alpine/10 bg-graphite">
          <video
            className="aspect-video w-full"
            src="/media/motus-film.mp4"
            poster="/media/film-pour.webp"
            controls
            preload="none"
            playsInline
            aria-label={t.product.filmTitle}
          />
        </div>
        <p className="mt-4 text-sm text-mist">{t.product.filmNote}</p>
      </div>
    </section>
  );
}
