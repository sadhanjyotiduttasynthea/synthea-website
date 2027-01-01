import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";
import { Prose } from "@/components/ui/Prose";
import { LegalNoticeText, LEGAL_UPDATED } from "@/content/legal";
import { getDictionary, type Locale } from "@/i18n/config";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/legal">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMeta(lang as Locale, "/legal", t.footer.legalNotice, t.footer.legalNotice);
}

export default async function Page({ params }: PageProps<"/[lang]/legal">) {
  const lang = (await params).lang as Locale;
  const t = getDictionary(lang);
  return (
    <>
      <PageIntro label={t.footer.legal} title={t.footer.legalNotice} intro={`${t.legalPages.lastUpdated}: ${LEGAL_UPDATED}`} />
      <section className="container-m pb-28">
        <Prose>
          <LegalNoticeText lang={lang} />
        </Prose>
      </section>
    </>
  );
}
