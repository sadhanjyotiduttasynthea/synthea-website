"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/ui/Wordmark";
import { locales, path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import { cn } from "@/lib/cn";

function switchLang(pathname: string, to: Locale) {
  const parts = pathname.split("/");
  parts[1] = to;
  return parts.join("/") || `/${to}/`;
}

function LangSwitch({ className, lang, pathname, label, onPick }: { className?: string; lang: Locale; pathname: string; label: string; onPick: () => void }) {
  return (
    <div role="group" aria-label={label} className={cn("flex items-center rounded-full border border-alpine/20 p-0.5", className)}>
      {locales.map((l) => (
        <Link
          key={l}
          href={switchLang(pathname, l)}
          hrefLang={l}
          lang={l}
          aria-current={l === lang ? "true" : undefined}
          onClick={onPick}
          className={cn(
            "grid min-h-9 min-w-10 place-items-center rounded-full px-2 font-mono text-[0.72rem] uppercase tracking-widest transition-colors",
            l === lang ? "bg-alpine text-obsidian" : "text-alpine/70 hover:text-alpine",
          )}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}

export function SiteHeader({ lang, t }: { lang: Locale; t: Dictionary }) {
  const pathname = usePathname() ?? `/${lang}/`;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => {
      setOpen(false);
      document.documentElement.style.overflow = "";
      buttonRef.current?.focus();
    };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, []);

  const links = [
    { href: path(lang, "/#experience"), label: t.nav.experience },
    { href: path(lang, "/products/portable-coffee-tea-maker"), label: t.nav.product },
    { href: path(lang, "/#teams"), label: t.nav.teams },
    { href: path(lang, "/#about"), label: t.nav.about },
    { href: path(lang, "/#faq"), label: t.nav.faq },
  ];


  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500",
        scrolled ? "border-b border-alpine/10 bg-obsidian/80 backdrop-blur-xl" : "border-b border-transparent",
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-orange focus:px-4 focus:py-2 focus:text-obsidian">
        {t.nav.skip}
      </a>
      <div className="container-m flex h-[var(--header-h)] items-center justify-between gap-6">
        <Link href={path(lang)} aria-label={t.nav.home}>
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center px-3.5 text-[0.88rem] text-alpine/75 transition-colors hover:text-alpine">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <LangSwitch className="hidden sm:flex" lang={lang} pathname={pathname} label={t.nav.language} onPick={() => setOpen(false)} />
          <Link
            href={path(lang, "/pre-order")}
            className="hidden min-h-11 items-center rounded-full bg-orange px-5 text-sm font-semibold text-obsidian transition-colors hover:bg-alpine sm:inline-flex"
          >
            {t.nav.preorder}
          </Link>
          <button
            ref={buttonRef}
            type="button"
            aria-label={t.nav.menu}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="grid size-11 place-items-center rounded-full border border-alpine/20 lg:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </button>
        </div>
      </div>

      <dialog ref={dialogRef} aria-label={t.nav.menu} className="m-0 h-dvh max-h-none w-full max-w-none bg-obsidian p-0 text-alpine backdrop:bg-black/60">
        <div className="container-m flex h-[var(--header-h)] items-center justify-between">
          <Wordmark />
          <button type="button" aria-label={t.nav.close} onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full border border-alpine/20">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <nav aria-label="Mobile" className="container-m flex h-[calc(100dvh-var(--header-h))] flex-col overflow-y-auto pb-8 pt-6">
          <ul className="border-t border-alpine/10">
            {links.map((l) => (
              <li key={l.href} className="border-b border-alpine/10">
                <Link href={l.href} onClick={() => setOpen(false)} className="font-display flex min-h-16 items-center text-3xl">
                  {l.label}
                </Link>
              </li>
            ))}
            <li className="border-b border-alpine/10">
              <Link href={path(lang, "/waitlist")} onClick={() => setOpen(false)} className="font-display flex min-h-16 items-center text-3xl">
                {t.nav.waitlist}
              </Link>
            </li>
          </ul>
          <div className="mt-auto flex flex-col gap-4 pt-10">
            <LangSwitch className="self-start" lang={lang} pathname={pathname} label={t.nav.language} onPick={() => setOpen(false)} />
            <Link href={path(lang, "/pre-order")} onClick={() => setOpen(false)} className="flex min-h-14 items-center justify-center rounded-full bg-orange font-semibold text-obsidian">
              {t.nav.preorder}
            </Link>
          </div>
        </nav>
      </dialog>
    </header>
  );
}
