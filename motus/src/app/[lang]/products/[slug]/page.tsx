import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProductIntro } from "@/components/product/ProductIntro";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductFilm } from "@/components/product/ProductFilm";
import { UseCases } from "@/components/product/UseCases";
import { ProductSpecs } from "@/components/product/ProductSpecs";
import { WaitlistBand } from "@/components/home/WaitlistBand";
import { getProduct, products } from "@/content/products";
import { getDictionary, locales, path, type Locale } from "@/i18n/config";
import { jsonLd, pageMeta } from "@/lib/seo";
import { site } from "@/content/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((lang) => products.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/products/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const t = getDictionary(lang);
  const p = getProduct(slug);
  if (!p) return {};
  return pageMeta(lang as Locale, `/products/${slug}`, t.productPage.metaTitle, t.productPage.metaDescription);
}

export default async function ProductPage({ params }: PageProps<"/[lang]/products/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Locale;
  const t = getDictionary(lang);
  const product = getProduct(slug);
  if (!product) notFound();
  // Structured data uses verified information only (no price, no specifications until confirmed).
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name[lang],
    description: t.product.intro,
    brand: { "@type": "Brand", name: "MOTUS" },
    manufacturer: { "@type": "Organization", name: site.parent.name, url: site.parent.url },
    image: product.gallery.map((g) => `${site.url}/media/${g.image}-1672.webp`),
    url: `${site.url}${path(lang, `/products/${slug}`)}`,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
      <div className="container-m pt-24">
        <Link href={path(lang)} className="inline-flex min-h-11 items-center gap-2 text-sm text-alpine/70 hover:text-alpine">
          <ArrowLeft aria-hidden className="size-4" /> {t.productPage.back}
        </Link>
      </div>
      <ProductIntro lang={lang} t={t} showDetailsLink={false} headingLevel="h1" />
      <ProductGallery product={product} lang={lang} t={t} />
      <ProductFilm t={t} />
      <UseCases t={t} />
      <ProductSpecs product={product} lang={lang} t={t} />
      <WaitlistBand lang={lang} t={t} />
    </>
  );
}
