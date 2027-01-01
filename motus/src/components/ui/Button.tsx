import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "orange" | "ghost" | "light" | "dark";
const styles: Record<Variant, string> = {
  orange: "bg-orange text-obsidian hover:bg-alpine",
  ghost: "border border-alpine/30 text-alpine hover:border-alpine hover:bg-alpine hover:text-obsidian",
  light: "bg-alpine text-obsidian hover:bg-orange",
  dark: "bg-obsidian text-alpine hover:bg-orange hover:text-obsidian",
};

export function Button({
  href,
  children,
  variant = "orange",
  icon = "arrow",
  className,
  external,
}: {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  icon?: "arrow" | "out" | "none";
  className?: string;
  external?: boolean;
}) {
  const Icon = icon === "out" ? ArrowUpRight : ArrowRight;
  const cls = cn(
    "group inline-flex min-h-12 items-center justify-center gap-3 rounded-full px-7 text-[0.92rem] font-semibold tracking-wide transition-colors duration-300",
    styles[variant],
    className,
  );
  const inner = (
    <>
      <span>{children}</span>
      {icon !== "none" && <Icon aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />}
    </>
  );
  return external ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}
