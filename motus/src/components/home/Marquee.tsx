import type { Dictionary } from "@/i18n/en";

export function Marquee({ t }: { t: Dictionary }) {
  const words = [t.footer.tagline, ...t.experience.items.map((i) => i.title)];
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-10 pr-10">
      {words.map((w) => (
        <li key={w} className="flex items-center gap-10 whitespace-nowrap">
          <span className="font-display text-[clamp(1.5rem,1rem+2vw,2.8rem)]">{w}</span>
          <span aria-hidden className="size-2 rotate-45 bg-orange" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="group overflow-hidden border-y border-alpine/10 bg-obsidian py-6" aria-hidden>
      <div className="animate-marquee flex w-max group-hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
