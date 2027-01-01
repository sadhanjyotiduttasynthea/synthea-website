import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";

export function Teams({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section id="teams" aria-labelledby="teams-title" className="theme-light py-24 sm:py-32">
      <div className="container-m">
        <p className="eyebrow flex items-center gap-3 text-muted">
          <span aria-hidden className="h-px w-10 bg-orange" /> {t.teams.label}
        </p>
        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-end">
          <h2 id="teams-title" className="text-[length:var(--text-h2)] lg:col-span-8">
            {t.teams.title}
          </h2>
          <p className="text-lead text-muted lg:col-span-4">{t.teams.text}</p>
        </div>

        <h3 className="eyebrow mt-20 font-mono text-muted">{t.teams.audiencesTitle}</h3>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {t.teams.audiences.map((a, i) => (
            <li key={a} className="font-display flex items-center gap-6 text-[clamp(1.6rem,1rem+2.4vw,3.2rem)] leading-tight">
              {a}
              {i < t.teams.audiences.length - 1 && <span aria-hidden className="size-2 rotate-45 bg-orange" />}
            </li>
          ))}
        </ul>

        <h3 className="eyebrow mt-20 font-mono text-muted">{t.teams.opportunitiesTitle}</h3>
        <ul className="mt-6 grid border-t border-ink/15 sm:grid-cols-2 lg:grid-cols-3">
          {t.teams.opportunities.map((o, i) => (
            <li key={o.title} className="border-b border-ink/15 py-7 sm:odd:pr-8 lg:px-0 lg:pr-10">
              <Reveal delay={(i % 3) * 0.06}>
                <span className="font-mono text-xs text-orange-dark">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-3 text-xl font-semibold">{o.title}</p>
                <p className="mt-2 text-muted">{o.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl text-sm text-muted">{t.teams.note}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button href={`${path(lang, "/pre-order")}?category=business`} variant="dark">
            {t.teams.ctaGroup}
          </Button>
          <Button href={`${path(lang, "/pre-order")}?category=retailer`} variant="dark" className="bg-transparent !text-ink ring-1 ring-ink/30 hover:!bg-ink hover:!text-alpine">
            {t.teams.ctaPartner}
          </Button>
        </div>
      </div>
    </section>
  );
}
