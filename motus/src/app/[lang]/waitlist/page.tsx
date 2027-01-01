import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";
import { WaitlistForm } from "@/components/forms/WaitlistForm";
import { getDictionary, type Locale } from "@/i18n/config";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/waitlist">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMeta(lang as Locale, "/waitlist", t.waitlistPage.metaTitle, t.waitlistPage.metaDescription, "/media/above-the-clouds-1672.webp");
}

export default async function WaitlistPage({ params }: PageProps<"/[lang]/waitlist">) {
  const lang = (await params).lang as Locale;
  const t = getDictionary(lang);
  return (
    <>
      <PageIntro label={t.waitlistPage.label} title={t.waitlistPage.title} intro={t.waitlistPage.intro} />
      <section className="container-m pb-28">
        <div className="max-w-3xl">
          <WaitlistForm lang={lang} t={t} />
        </div>
      </section>
    </>
  );
}
