import { Plus } from "lucide-react";
import type { Dictionary } from "@/i18n/en";
import { jsonLd } from "@/lib/seo";

export function Faq({ t }: { t: Dictionary }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.faq.items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-graphite py-24 sm:py-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
      <div className="container-m grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow flex items-center gap-3 text-glacier">
            <span aria-hidden className="h-px w-10 bg-orange" /> {t.faq.label}
          </p>
          <h2 id="faq-title" className="mt-6 text-[length:var(--text-h2)]">
            {t.faq.title}
          </h2>
        </div>
        <div className="border-t border-alpine/10 lg:col-span-8">
          {t.faq.items.map((f) => (
            <details key={f.q} className="group border-b border-alpine/10">
              <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-6 py-5 text-lg font-semibold hover:text-orange">
                {f.q}
                <Plus aria-hidden className="size-5 shrink-0 text-orange transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="max-w-3xl pb-6 leading-relaxed text-alpine/70">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
