import type { Metadata } from "next";
import { PageIntro } from "@/components/ui/PageIntro";
import { PreorderForm } from "@/components/forms/PreorderForm";
import { Picture } from "@/components/ui/Picture";
import { getDictionary, type Locale } from "@/i18n/config";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/pre-order">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return pageMeta(lang as Locale, "/pre-order", t.preorderPage.metaTitle, t.preorderPage.metaDescription);
}

export default async function PreorderPage({ params }: PageProps<"/[lang]/pre-order">) {
  const lang = (await params).lang as Locale;
  const t = getDictionary(lang);
  return (
    <>
      <PageIntro label={t.preorderPage.label} title={t.preorderPage.title} intro={t.preorderPage.intro} />
      <section className="container-m grid gap-10 pb-28 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <PreorderForm lang={lang} t={t} />
        </div>
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-28 overflow-hidden rounded-3xl border border-alpine/10">
            <div className="aspect-[4/5]">
              <Picture name="studio-branding" alt={t.product.name} sizes="30vw" className="object-[50%_30%]" />
            </div>
            <ul className="space-y-2 bg-graphite p-6 text-sm text-alpine/75">
              {t.form.review.notice.map((n) => (
                <li key={n} className="flex gap-3">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rotate-45 bg-orange" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>
    </>
  );
}
