import { cn } from "@/lib/cn";
export function Label({ children, index, className, tone = "dark" }: { children: React.ReactNode; index?: string; className?: string; tone?: "dark" | "light" }) {
  return (
    <p className={cn("eyebrow flex items-center gap-3", tone === "dark" ? "text-glacier" : "text-muted", className)}>
      {index && <span className="text-orange">{index}</span>}
      <span aria-hidden className={cn("h-px w-8", tone === "dark" ? "bg-glacier/50" : "bg-ink/30")} />
      <span>{children}</span>
    </p>
  );
}
