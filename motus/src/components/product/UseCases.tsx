import { Picture } from "@/components/ui/Picture";
import type { Dictionary } from "@/i18n/en";

export function UseCases({ t }: { t: Dictionary }) {
  const images = ["backpack-product-reveal", "yacht-ritual"];
  return (
    <section aria-labelledby="usecases-title" className="bg-obsidian py-24 sm:py-32">
      <div className="container-m">
        <h2 id="usecases-title" className="text-[length:var(--text-h2)]">
          {t.product.useCasesTitle}
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {t.product.useCases.map((u, i) => (
            <article key={u.title} className="group relative isolate flex min-h-[28rem] items-end overflow-hidden rounded-3xl">
              <div className="absolute inset-0 -z-20 transition-transform duration-[1400ms] ease-out group-hover:scale-105">
                <Picture name={images[i]} alt="" sizes="(min-width: 768px) 50vw, 100vw" />
              </div>
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />
              <div className="p-8">
                <h3 className="font-display text-5xl text-orange">{u.title}</h3>
                <p className="mt-3 max-w-sm text-alpine/80">{u.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
