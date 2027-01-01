import type { Metadata } from "next";
import { site } from "@/content/site";
import { locales, ogLocales, type Locale } from "@/i18n/config";

/** Per-page metadata with canonical + hreflang alternates for every language. */
export function pageMeta(lang: Locale, route: string, title: string, description: string, image = "/media/engineered-precision-1672.webp"): Metadata {
  const r = route.replace(/^\/+|\/+$/g, "");
  const p = (l: string) => `/${l}/${r ? `${r}/` : ""}`;
  return {
    title,
    description,
    alternates: {
      canonical: p(lang),
      languages: { ...Object.fromEntries(locales.map((l) => [l, p(l)])), "x-default": p("en") },
    },
    openGraph: {
      type: "website",
      url: p(lang),
      siteName: site.name,
      locale: ogLocales[lang],
      title,
      description,
      images: [{ url: image, width: 1672, height: 941, alt: "MOTUS by Synthea" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
