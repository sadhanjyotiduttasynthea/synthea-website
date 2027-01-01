import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { Manifesto } from "@/components/home/Manifesto";
import { Marquee } from "@/components/home/Marquee";
import { Experience } from "@/components/home/Experience";
import { ProductIntro } from "@/components/product/ProductIntro";
import { ProductFilm } from "@/components/product/ProductFilm";
import { Individuals } from "@/components/home/Individuals";
import { Teams } from "@/components/home/Teams";
import { About } from "@/components/home/About";
import { Faq } from "@/components/home/Faq";
import { WaitlistBand } from "@/components/home/WaitlistBand";
import { getDictionary, type Locale } from "@/i18n/config";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(lang);
  return { ...pageMeta(lang as Locale, "/", t.meta.title, t.meta.description), title: { absolute: t.meta.title } };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = getDictionary(lang);
  return (
    <>
      <Hero lang={lang} t={t} />
      <Manifesto t={t} />
      <Marquee t={t} />
      <Experience t={t} />
      <ProductIntro lang={lang} t={t} />
      <ProductFilm t={t} />
      <Individuals lang={lang} t={t} />
      <Teams lang={lang} t={t} />
      <About t={t} />
      <Faq t={t} />
      <WaitlistBand lang={lang} t={t} />
    </>
  );
}
