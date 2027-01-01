export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-3xl leading-relaxed text-alpine/80 [&_a]:text-orange [&_a]:underline [&_a]:underline-offset-2 [&_h2]:font-display [&_h2]:mt-14 [&_h2]:text-3xl [&_h2]:text-alpine [&_li]:mt-2 [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
      {children}
    </div>
  );
}
