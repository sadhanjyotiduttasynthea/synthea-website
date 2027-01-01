import type { Product } from "@/content/products";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";

export function ProductSpecs({ product, lang, t }: { product: Product; lang: Locale; t: Dictionary }) {
  return (
    <section aria-labelledby="specs-title" className="bg-graphite py-24 sm:py-32">
      <div className="container-m grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="eyebrow flex items-center gap-3 text-glacier">
            <span aria-hidden className="h-px w-10 bg-orange" /> {t.product.specsLabel}
          </p>
          <h2 id="specs-title" className="mt-6 text-[length:var(--text-h2)]">
            {t.product.specsTitle}
          </h2>
          <p className="mt-6 max-w-md text-alpine/65">{t.product.specsNote}</p>
        </div>
        <dl className="divide-y divide-alpine/10 border-y border-alpine/10 lg:col-span-7">
          {product.specs.map((s) => (
            <div key={s.key} className="grid grid-cols-2 gap-4 py-5">
              <dt className="text-alpine/70">{s.label[lang]}</dt>
              <dd className={s.value ? "font-medium" : "font-mono text-sm uppercase tracking-wider text-mist"}>
                {s.value ? s.value[lang] : t.product.tbc}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
