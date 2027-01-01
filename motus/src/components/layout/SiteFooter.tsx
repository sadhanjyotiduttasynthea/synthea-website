import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import { site } from "@/content/site";

export function SiteFooter({ lang, t }: { lang: Locale; t: Dictionary }) {
  const year = new Date().getFullYear();
  const col = "flex min-h-9 items-center text-sm text-alpine/70 hover:text-alpine";
  return (
    <footer className="border-t border-alpine/10 bg-obsidian">
      <div className="container-m grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Wordmark />
          <p className="font-display mt-8 text-4xl">{t.footer.tagline}</p>
          <p className="mt-4 text-sm text-mist">{t.footer.brand}</p>
        </div>
        <nav aria-label={t.footer.explore} className="md:col-span-2">
          <h2 className="eyebrow font-mono text-glacier">{t.footer.explore}</h2>
          <ul className="mt-4">
            <li><Link className={col} href={path(lang, "/#experience")}>{t.nav.experience}</Link></li>
            <li><Link className={col} href={path(lang, "/products/portable-coffee-tea-maker")}>{t.nav.product}</Link></li>
            <li><Link className={col} href={path(lang, "/#teams")}>{t.nav.teams}</Link></li>
            <li><Link className={col} href={path(lang, "/#faq")}>{t.nav.faq}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t.footer.company} className="md:col-span-2">
          <h2 className="eyebrow font-mono text-glacier">{t.footer.company}</h2>
          <ul className="mt-4">
            <li><Link className={col} href={path(lang, "/pre-order")}>{t.nav.preorder}</Link></li>
            <li><Link className={col} href={path(lang, "/waitlist")}>{t.nav.waitlist}</Link></li>
            <li><a className={col} href={site.parent.url}>{t.footer.synthea}</a></li>
            <li><a className={`${col} break-all`} href={`mailto:${site.contactEmail}`}>{t.footer.contact}</a></li>
          </ul>
        </nav>
        <nav aria-label={t.footer.legal} className="md:col-span-3">
          <h2 className="eyebrow font-mono text-glacier">{t.footer.legal}</h2>
          <ul className="mt-4">
            <li><Link className={col} href={path(lang, "/privacy")}>{t.footer.privacy}</Link></li>
            <li><Link className={col} href={path(lang, "/legal")}>{t.footer.legalNotice}</Link></li>
            <li><Link className={col} href={path(lang, "/pre-order-terms")}>{t.footer.terms}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-alpine/10">
        <p className="container-m py-6 text-xs text-mist">
          © {year} {site.parent.name}. {t.footer.rights}
        </p>
      </div>
    </footer>
  );
}
