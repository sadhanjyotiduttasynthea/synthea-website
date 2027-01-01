"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AlertCircle, Check as CheckIcon, Loader2 } from "lucide-react";
import { Check, Honeypot, Select, TextInput } from "./fields";
import * as v from "./validate";
import type { ErrorCode } from "./validate";
import { categories, intendedUses } from "@/content/options";
import { localizedCountries } from "@/content/countries";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import { useIsClient } from "@/lib/useIsClient";

type Data = {
  name: string;
  email: string;
  country: string;
  category: string;
  quantity: string;
  intendedUse: string;
  consent: boolean;
  marketing: boolean;
};

export function WaitlistForm({ lang, t }: { lang: Locale; t: Dictionary }) {
  const f = t.form;
  const w = t.waitlistPage;
  // Country names come from the browser (Intl) — built after hydration to avoid server/client mismatches.
  const isClient = useIsClient();
  const countries = useMemo(() => (isClient ? localizedCountries(lang) : []), [lang, isClient]);
  const [d, setD] = useState<Data>({ name: "", email: "", country: lang === "fr" ? "FR" : "", category: "", quantity: "1", intendedUse: "", consent: false, marketing: false });
  const [errors, setErrors] = useState<Partial<Record<keyof Data, ErrorCode>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [hp, setHp] = useState("");
  const startedAt = useRef(0);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  useEffect(() => {
    if (status === "done") doneRef.current?.focus();
  }, [status]);

  const set = <K extends keyof Data>(k: K) => (value: Data[K]) => {
    setD((p) => ({ ...p, [k]: value }));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };
  const err = (k: keyof Data) => (errors[k] ? f.errors[errors[k] as ErrorCode] : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const x: Partial<Record<keyof Data, ErrorCode>> = {
      name: v.req(d.name, 120),
      email: v.email(d.email),
      country: v.country(d.country),
      category: v.oneOf(d.category, categories, "category"),
      quantity: v.quantity(d.quantity),
      intendedUse: v.oneOf(d.intendedUse, intendedUses),
      consent: d.consent ? undefined : "consent",
    };
    for (const k of Object.keys(x) as (keyof Data)[]) if (!x[k]) delete x[k];
    if (Object.keys(x).length) {
      setErrors(x);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("#waitlist [aria-invalid='true']")?.focus());
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/waitlist.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...d, quantity: Number(d.quantity), lang, startedAt: startedAt.current, company_site: hp }),
      });
      const json = (await res.json().catch(() => null)) as { ok: boolean; message?: string; fieldErrors?: Partial<Record<keyof Data, ErrorCode>> } | null;
      if (res.ok && json?.ok) {
        setStatus("done");
        return;
      }
      if (json?.fieldErrors) setErrors(json.fieldErrors);
      setMessage(json?.message ?? f.errorGeneric);
      setStatus("error");
    } catch {
      setMessage(f.errorNetwork);
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-alpine/10 bg-graphite p-8 sm:p-12">
        <span className="grid size-14 place-items-center rounded-full bg-orange text-obsidian">
          <CheckIcon aria-hidden className="size-7" />
        </span>
        <h2 ref={doneRef} tabIndex={-1} className="mt-8 text-[length:var(--text-h2)] outline-none">
          {w.successTitle}
        </h2>
        <p className="mt-6 max-w-xl text-lead text-alpine/75" role="status">
          {w.successText}
        </p>
        <Link href={path(lang)} className="mt-10 inline-flex min-h-12 items-center rounded-full bg-alpine px-7 font-semibold text-obsidian hover:bg-orange">
          {f.success.home}
        </Link>
      </motion.div>
    );
  }

  return (
    <form id="waitlist" noValidate onSubmit={submit} className="rounded-3xl border border-alpine/10 bg-graphite p-6 sm:p-10">
      <Honeypot value={hp} onChange={setHp} />
      {status === "error" && message && (
        <div role="alert" className="mb-8 flex gap-3 rounded-2xl border border-orange/40 bg-orange/10 p-4 text-sm">
          <AlertCircle aria-hidden className="size-5 shrink-0 text-orange" />
          <p>{message}</p>
        </div>
      )}
      <div className="grid gap-6 sm:grid-cols-2">
        <TextInput name="name" label={f.fields.name} value={d.name} onChange={set("name")} autoComplete="name" required error={err("name")} optionalLabel={f.optional} maxLength={120} />
        <TextInput name="email" type="email" inputMode="email" label={f.fields.email} value={d.email} onChange={set("email")} autoComplete="email" required error={err("email")} optionalLabel={f.optional} maxLength={254} />
        <Select name="country" label={f.fields.country} value={d.country} onChange={set("country")} autoComplete="country" placeholder={f.selectPlaceholder} options={countries.map((c) => ({ value: c.code, label: c.name }))} required error={err("country")} optionalLabel={f.optional} />
        <Select name="category" label={f.category.legend} value={d.category} onChange={set("category")} placeholder={f.selectPlaceholder} options={categories.map((c) => ({ value: c, label: f.category.options[c] }))} required error={err("category")} optionalLabel={f.optional} />
        <TextInput name="quantity" type="number" inputMode="numeric" label={f.fields.estimatedQuantity} value={d.quantity} onChange={set("quantity")} required error={err("quantity")} optionalLabel={f.optional} />
        <Select name="use" label={f.fields.intendedUse} value={d.intendedUse} onChange={set("intendedUse")} placeholder={f.selectPlaceholder} options={intendedUses.map((u) => ({ value: u, label: f.intendedUse[u] }))} required error={err("intendedUse")} optionalLabel={f.optional} />
      </div>
      <div className="mt-8 space-y-5">
        <Check name="consent" checked={d.consent} onChange={set("consent")} error={err("consent")}>
          {w.consent} (
          <Link href={path(lang, "/privacy")} className="text-orange underline underline-offset-2" target="_blank">
            {f.consent.privacyLink}
          </Link>
          ) <span className="text-orange">*</span>
        </Check>
        <Check name="marketing" checked={d.marketing} onChange={set("marketing")}>
          {f.consent.marketing}
        </Check>
      </div>
      <div className="mt-10 border-t border-alpine/10 pt-8">
        <button type="submit" disabled={status === "sending"} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-orange px-8 font-semibold text-obsidian hover:bg-alpine disabled:cursor-wait disabled:opacity-70">
          {status === "sending" ? (
            <>
              <Loader2 aria-hidden className="size-4 animate-spin" /> {f.submitting}
            </>
          ) : (
            w.submit
          )}
        </button>
      </div>
    </form>
  );
}
