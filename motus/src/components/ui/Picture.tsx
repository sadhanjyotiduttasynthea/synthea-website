/* eslint-disable @next/next/no-img-element -- static export: responsive srcset from pre-generated sizes */
import { cn } from "@/lib/cn";

type Props = {
  name: string;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
};

/** Responsive image from public/media/<name>-{640,1024,1672}.webp. */
export function Picture({ name, alt, sizes = "100vw", className, priority = false }: Props) {
  return (
    <img
      src={`/media/${name}-1024.webp`}
      srcSet={`/media/${name}-640.webp 640w, /media/${name}-1024.webp 1024w, /media/${name}-1672.webp 1672w`}
      sizes={sizes}
      alt={alt}
      width={1672}
      height={941}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
