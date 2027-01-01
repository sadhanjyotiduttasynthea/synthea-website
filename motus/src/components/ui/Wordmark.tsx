import { cn } from "@/lib/cn";
/** MOTUS wordmark, echoing the thin, widely spaced lettering on the device. */
export function Wordmark({ className, sub = true }: { className?: string; sub?: boolean }) {
  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <span className="text-[1.15rem] font-light tracking-[0.42em]" style={{ fontFamily: "var(--font-body)" }}>
        MOTUS
      </span>
      {sub && <span className="mt-1 text-[0.58rem] tracking-[0.2em] text-mist">by Synthea</span>}
    </span>
  );
}
