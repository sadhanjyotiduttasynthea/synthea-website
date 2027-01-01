export function PageIntro({ label, title, intro }: { label: string; title: string; intro?: string }) {
  return (
    <section className="relative isolate overflow-hidden pb-12 pt-36 sm:pt-44">
      <div aria-hidden className="hairline-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="container-m">
        <p className="eyebrow flex items-center gap-3 text-glacier">
          <span aria-hidden className="h-px w-10 bg-orange" /> {label}
        </p>
        <h1 className="mt-6 max-w-5xl text-[length:var(--text-h1)]">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lead text-alpine/70">{intro}</p>}
      </div>
    </section>
  );
}
