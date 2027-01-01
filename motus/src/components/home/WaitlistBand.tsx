import { Picture } from "@/components/ui/Picture";
import { Button } from "@/components/ui/Button";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";

export function WaitlistBand({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section aria-labelledby="waitlist-band-title" className="relative isolate overflow-hidden py-32 sm:py-44">
      <div className="absolute inset-0 -z-20">
        <Picture name="above-the-clouds" alt="" />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-obsidian/60" />
      <div className="container-m text-center">
        <h2 id="waitlist-band-title" className="mx-auto max-w-4xl text-[length:var(--text-h1)]">
          {t.waitlistBand.title}
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lead text-alpine/80">{t.waitlistBand.text}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button href={path(lang, "/waitlist")}>{t.waitlistBand.cta}</Button>
          <Button href={path(lang, "/pre-order")} variant="ghost">
            {t.nav.preorder}
          </Button>
        </div>
      </div>
    </section>
  );
}
