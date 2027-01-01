"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowLeft, ArrowRight, Check as CheckIcon, Loader2 } from "lucide-react";
import { Check, Honeypot, Select, TextArea, TextInput } from "./fields";
import * as v from "./validate";
import type { ErrorCode } from "./validate";
import { beverages, categories, deliveryPeriods, intendedUses, organizationCategories, type Category } from "@/content/options";
import { localizedCountries } from "@/content/countries";
import { orderableProducts } from "@/content/products";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/en";
import { cn } from "@/lib/cn";
import { useIsClient } from "@/lib/useIsClient";

type Data = {
  category: string;
  firstName: string;
  lastName: string;
  email: string;
  dialCountry: string;
  phone: string;
  organization: string;
  role: string;
  website: string;
  product: string;
  quantity: string;
  beverage: string;
  intendedUse: string;
  deliveryPeriod: string;
  comments: string;
  country: string;
  city: string;
  postalCode: string;
  deliveryNotes: string;
  terms: boolean;
  marketing: boolean;
};

type Errors = Partial<Record<keyof Data, ErrorCode>>;

const STEP_FIELDS: (keyof Data)[][] = [
  ["category"],
  ["firstName", "lastName", "email", "dialCountry", "phone", "organization", "role", "website"],
  ["product", "quantity", "beverage", "intendedUse", "deliveryPeriod", "comments"],
  ["country", "city", "postalCode", "deliveryNotes"],
  ["terms"],
];

export function PreorderForm({ lang, t }: { lang: Locale; t: Dictionary }) {
  const f = t.form;
  // Country names come from the browser (Intl) — built after hydration to avoid server/client mismatches.
  const isClient = useIsClient();
  const countries = useMemo(() => (isClient ? localizedCountries(lang) : []), [lang, isClient]);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [reference, setReference] = useState("");
  const [hp, setHp] = useState("");
  const startedAt = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const [d, setD] = useState<Data>({
    category: "",
    firstName: "",
    lastName: "",
    email: "",
    dialCountry: lang === "fr" ? "FR" : "",
    phone: "",
    organization: "",
    role: "",
    website: "",
    product: orderableProducts.length === 1 ? orderableProducts[0].id : "",
    quantity: "1",
    beverage: "",
    intendedUse: "",
    deliveryPeriod: "",
    comments: "",
    country: lang === "fr" ? "FR" : "",
    city: "",
    postalCode: "",
    deliveryNotes: "",
    terms: false,
    marketing: false,
  });
  const set = <K extends keyof Data>(k: K) => (value: Data[K]) => {
    setD((prev) => ({ ...prev, [k]: value }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const isOrg = organizationCategories.includes(d.category as Category);

  // Preselect a category from links such as ?category=business, and record when the form was opened.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("category");
    startedAt.current = Date.now();
    if (c && (categories as readonly string[]).includes(c)) {
      // Syncing from an external source (the URL) after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setD((prev) => ({ ...prev, category: c, quantity: c === "individual" ? "1" : prev.quantity }));
    }
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step, status]);

  function validate(i: number): Errors {
    const e: Errors = {};
    if (i === 0) e.category = v.oneOf(d.category, categories, "category");
    if (i === 1) {
      e.firstName = v.req(d.firstName, 80);
      e.lastName = v.req(d.lastName, 80);
      e.email = v.email(d.email);
      e.dialCountry = d.dialCountry ? undefined : "dialCode";
      e.phone = !d.phone.trim() ? "required" : v.rx.phone.test(d.phone.trim()) ? undefined : "phone";
      e.organization = isOrg ? v.req(d.organization, 160) : v.opt(d.organization, 160);
      e.role = v.opt(d.role, 120);
      e.website = d.website.trim() && !v.rx.url.test(d.website.trim()) ? "url" : undefined;
    }
    if (i === 2) {
      e.product = v.oneOf(d.product, orderableProducts.map((p) => p.id));
      e.quantity = v.quantity(d.quantity);
      e.beverage = v.oneOf(d.beverage, beverages);
      e.intendedUse = v.oneOf(d.intendedUse, intendedUses);
      e.deliveryPeriod = v.oneOf(d.deliveryPeriod, deliveryPeriods);
      e.comments = v.opt(d.comments, 2000);
    }
    if (i === 3) {
      e.country = v.country(d.country);
      e.city = v.req(d.city, 100);
      e.postalCode = v.req(d.postalCode, 20);
      e.deliveryNotes = v.opt(d.deliveryNotes, 500);
    }
    if (i === 4) e.terms = d.terms ? undefined : "consent";
    for (const k of Object.keys(e) as (keyof Data)[]) if (!e[k]) delete e[k];
    return e;
  }

  function focusFirstError() {
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>("#preorder [aria-invalid='true']");
      el?.focus();
    });
  }

  function next() {
    const e = validate(step);
    if (Object.keys(e).length) {
      setErrors(e);
      focusFirstError();
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  }

  async function submit() {
    for (let i = 0; i <= 4; i++) {
      const e = validate(i);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        focusFirstError();
        return;
      }
    }
    setStatus("sending");
    setServerMessage("");
    const dial = countries.find((c) => c.code === d.dialCountry)?.dial ?? "";
    try {
      const res = await fetch("/api/preorder.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...d, dialCode: dial, quantity: Number(d.quantity), lang, startedAt: startedAt.current, company_site: hp }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: true; reference: string }
        | { ok: false; message?: string; fieldErrors?: Partial<Record<keyof Data, ErrorCode>> }
        | null;
      if (res.ok && json && json.ok) {
        setReference(json.reference);
        setStatus("done");
        return;
      }
      if (json && !json.ok && json.fieldErrors && Object.keys(json.fieldErrors).length) {
        setErrors(json.fieldErrors);
        const firstStep = STEP_FIELDS.findIndex((fields) => fields.some((k) => json.fieldErrors?.[k]));
        if (firstStep >= 0) setStep(firstStep);
      }
      setServerMessage(json && !json.ok && json.message ? json.message : f.errorGeneric);
      setStatus("error");
    } catch {
      setServerMessage(f.errorNetwork);
      setStatus("error");
    }
  }

  const err = (k: keyof Data) => (errors[k] ? f.errors[errors[k] as ErrorCode] : undefined);
  const label = <T extends string>(map: Record<string, string>, k: T) => map[k] ?? "—";

  if (status === "done") {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-alpine/10 bg-graphite p-8 sm:p-12">
        <span className="grid size-14 place-items-center rounded-full bg-orange text-obsidian">
          <CheckIcon aria-hidden className="size-7" />
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="mt-8 text-[length:var(--text-h2)] outline-none">
          {f.success.title}
        </h2>
        <p className="eyebrow mt-8 font-mono text-glacier">{f.success.reference}</p>
        <p className="mt-2 font-mono text-3xl tracking-widest text-orange" data-testid="reference">
          {reference}
        </p>
        <p className="mt-6 max-w-xl text-lead text-alpine/75" role="status">
          {f.success.text}
        </p>
        <Link href={path(lang)} className="mt-10 inline-flex min-h-12 items-center rounded-full bg-alpine px-7 font-semibold text-obsidian hover:bg-orange">
          {f.success.home}
        </Link>
      </motion.div>
    );
  }

  const stepTitle = f.steps[step];
  return (
    <div id="preorder" className="rounded-3xl border border-alpine/10 bg-graphite p-6 sm:p-10">
      {/* Progress */}
      <ol className="grid grid-cols-5 gap-2" aria-label={`${f.step} ${step + 1} ${f.of} 5`}>
        {f.steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}>
            <span className={cn("block h-1 rounded-full transition-colors duration-500", i <= step ? "bg-orange" : "bg-alpine/15")} />
            <span className={cn("mt-2 hidden text-[0.7rem] font-mono uppercase tracking-wider sm:block", i === step ? "text-alpine" : "text-mist")}>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-glacier">
        {f.step} {step + 1} {f.of} 5
      </p>
      <h2 ref={headingRef} tabIndex={-1} className="mt-2 text-4xl outline-none sm:text-5xl">
        {stepTitle}
      </h2>

      {status === "error" && serverMessage && (
        <div role="alert" className="mt-6 flex gap-3 rounded-2xl border border-orange/40 bg-orange/10 p-4 text-sm">
          <AlertCircle aria-hidden className="size-5 shrink-0 text-orange" />
          <p>{serverMessage}</p>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 4) next();
          else submit();
        }}
        className="mt-8"
      >
        <Honeypot value={hp} onChange={setHp} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3 }}>
            {step === 0 && (
              <fieldset aria-describedby={errors.category ? "category-error" : undefined}>
                <legend className="mb-4 text-lg font-medium">
                  {f.category.legend} <span className="text-orange" aria-hidden>*</span>
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {categories.map((c) => (
                    <label key={c} className="relative block cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        value={c}
                        checked={d.category === c}
                        onChange={() => {
                          set("category")(c);
                          if (c === "individual") set("quantity")("1");
                        }}
                        className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                      <span className="flex min-h-16 items-center gap-4 rounded-2xl border border-alpine/15 px-5 py-4 transition-colors peer-checked:border-orange peer-checked:bg-orange/10 peer-hover:border-alpine/40 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orange">
                        <span aria-hidden className={cn("size-4 shrink-0 rounded-full border-2", d.category === c ? "border-orange bg-orange shadow-[inset_0_0_0_3px_#202428]" : "border-alpine/30")} />
                        <span className="font-medium">{f.category.options[c]}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {errors.category && (
                  <p id="category-error" className="mt-3 flex items-center gap-1.5 text-sm text-orange">
                    <AlertCircle aria-hidden className="size-4" /> {err("category")}
                  </p>
                )}
              </fieldset>
            )}

            {step === 1 && (
              <div className="grid gap-6 sm:grid-cols-2">
                <TextInput name="given-name" label={f.fields.firstName} value={d.firstName} onChange={set("firstName")} autoComplete="given-name" required error={err("firstName")} optionalLabel={f.optional} maxLength={80} />
                <TextInput name="family-name" label={f.fields.lastName} value={d.lastName} onChange={set("lastName")} autoComplete="family-name" required error={err("lastName")} optionalLabel={f.optional} maxLength={80} />
                <TextInput name="email" className="sm:col-span-2" type="email" inputMode="email" label={f.fields.email} value={d.email} onChange={set("email")} autoComplete="email" required error={err("email")} optionalLabel={f.optional} maxLength={254} />
                <Select
                  name="dial"
                  label={f.fields.dialCode}
                  value={d.dialCountry}
                  onChange={set("dialCountry")}
                  placeholder={f.selectPlaceholder}
                  options={countries.map((c) => ({ value: c.code, label: `${c.name} (+${c.dial})` }))}
                  required
                  error={err("dialCountry")}
                  optionalLabel={f.optional}
                />
                <TextInput name="tel-national" type="tel" inputMode="tel" label={f.fields.phone} value={d.phone} onChange={set("phone")} autoComplete="tel-national" placeholder={f.placeholders.phone} required error={err("phone")} optionalLabel={f.optional} maxLength={20} />
                {(isOrg || d.category === "other") && (
                  <>
                    <TextInput name="organization" className="sm:col-span-2" label={f.fields.organization} value={d.organization} onChange={set("organization")} autoComplete="organization" required={isOrg} error={err("organization")} optionalLabel={f.optional} maxLength={160} />
                    <TextInput name="organization-title" label={f.fields.role} value={d.role} onChange={set("role")} autoComplete="organization-title" error={err("role")} optionalLabel={f.optional} maxLength={120} />
                    <TextInput name="url" type="url" inputMode="url" label={f.fields.website} value={d.website} onChange={set("website")} autoComplete="url" placeholder={f.placeholders.website} error={err("website")} optionalLabel={f.optional} maxLength={200} />
                  </>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-6 sm:grid-cols-2">
                <Select name="product" className="sm:col-span-2" label={f.fields.product} value={d.product} onChange={set("product")} placeholder={f.selectPlaceholder} options={orderableProducts.map((p) => ({ value: p.id, label: p.name[lang] }))} required error={err("product")} optionalLabel={f.optional} />
                <TextInput name="quantity" type="number" inputMode="numeric" label={f.fields.quantity} value={d.quantity} onChange={set("quantity")} required error={err("quantity")} optionalLabel={f.optional} />
                <Select name="beverage" label={f.fields.beverage} value={d.beverage} onChange={set("beverage")} placeholder={f.selectPlaceholder} options={beverages.map((b) => ({ value: b, label: f.beverage[b] }))} required error={err("beverage")} optionalLabel={f.optional} />
                <Select name="use" label={f.fields.intendedUse} value={d.intendedUse} onChange={set("intendedUse")} placeholder={f.selectPlaceholder} options={intendedUses.map((u) => ({ value: u, label: f.intendedUse[u] }))} required error={err("intendedUse")} optionalLabel={f.optional} />
                <Select name="period" label={f.fields.deliveryPeriod} value={d.deliveryPeriod} onChange={set("deliveryPeriod")} placeholder={f.selectPlaceholder} options={deliveryPeriods.map((p) => ({ value: p, label: f.deliveryPeriod[p] }))} required error={err("deliveryPeriod")} optionalLabel={f.optional} />
                <TextArea name="comments" className="sm:col-span-2" label={f.fields.comments} value={d.comments} onChange={set("comments")} placeholder={f.placeholders.comments} error={err("comments")} optionalLabel={f.optional} maxLength={2000} />
              </div>
            )}

            {step === 3 && (
              <div className="grid gap-6 sm:grid-cols-2">
                <p className="text-sm text-alpine/70 sm:col-span-2">{f.addressLater}</p>
                <Select name="country" className="sm:col-span-2" label={f.fields.country} value={d.country} onChange={set("country")} autoComplete="country" placeholder={f.selectPlaceholder} options={countries.map((c) => ({ value: c.code, label: c.name }))} required error={err("country")} optionalLabel={f.optional} />
                <TextInput name="address-level2" label={f.fields.city} value={d.city} onChange={set("city")} autoComplete="address-level2" required error={err("city")} optionalLabel={f.optional} maxLength={100} />
                <TextInput name="postal-code" label={f.fields.postalCode} value={d.postalCode} onChange={set("postalCode")} autoComplete="postal-code" required error={err("postalCode")} optionalLabel={f.optional} maxLength={20} />
                <TextArea name="notes" className="sm:col-span-2" label={f.fields.deliveryNotes} value={d.deliveryNotes} onChange={set("deliveryNotes")} placeholder={f.placeholders.deliveryNotes} error={err("deliveryNotes")} optionalLabel={f.optional} maxLength={500} />
              </div>
            )}

            {step === 4 && (
              <div>
                <Review d={d} lang={lang} t={t} countries={countries} goTo={setStep} label={label} />
                <ul className="mt-8 space-y-2 rounded-2xl border border-glacier/30 bg-glacier/5 p-6 text-sm">
                  {f.review.notice.map((n) => (
                    <li key={n} className="flex gap-3">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rotate-45 bg-glacier" />
                      {n}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 space-y-5">
                  <Check name="terms" checked={d.terms} onChange={set("terms")} error={err("terms")}>
                    {f.consent.terms} (
                    <Link href={path(lang, "/pre-order-terms")} className="text-orange underline underline-offset-2" target="_blank">
                      {f.consent.termsLink}
                    </Link>
                    ,{" "}
                    <Link href={path(lang, "/privacy")} className="text-orange underline underline-offset-2" target="_blank">
                      {f.consent.privacyLink}
                    </Link>
                    ) <span className="text-orange">*</span>
                  </Check>
                  <Check name="marketing" checked={d.marketing} onChange={set("marketing")}>
                    {f.consent.marketing}
                  </Check>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex flex-col-reverse gap-3 border-t border-alpine/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-alpine/20 px-6 font-medium hover:border-alpine">
              <ArrowLeft aria-hidden className="size-4" /> {f.back}
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={status === "sending"}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-orange px-8 font-semibold text-obsidian transition-colors hover:bg-alpine disabled:cursor-wait disabled:opacity-70"
          >
            {status === "sending" ? (
              <>
                <Loader2 aria-hidden className="size-4 animate-spin" /> {f.submitting}
              </>
            ) : step < 4 ? (
              <>
                {f.next} <ArrowRight aria-hidden className="size-4" />
              </>
            ) : (
              f.submit
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

function Review({
  d,
  lang,
  t,
  countries,
  goTo,
  label,
}: {
  d: Data;
  lang: Locale;
  t: Dictionary;
  countries: { code: string; dial: string; name: string }[];
  goTo: (n: number) => void;
  label: (map: Record<string, string>, k: string) => string;
}) {
  const f = t.form;
  const dial = countries.find((c) => c.code === d.dialCountry)?.dial;
  const sections: { step: number; rows: [string, string][] }[] = [
    { step: 0, rows: [[f.category.legend, label(f.category.options, d.category)]] },
    {
      step: 1,
      rows: [
        [`${f.fields.firstName} / ${f.fields.lastName}`, `${d.firstName} ${d.lastName}`],
        [f.fields.email, d.email],
        [f.fields.phone, `+${dial ?? ""} ${d.phone}`],
        ...(d.organization ? ([[f.fields.organization, d.organization]] as [string, string][]) : []),
        ...(d.role ? ([[f.fields.role, d.role]] as [string, string][]) : []),
        ...(d.website ? ([[f.fields.website, d.website]] as [string, string][]) : []),
      ],
    },
    {
      step: 2,
      rows: [
        [f.fields.product, orderableProducts.find((p) => p.id === d.product)?.name[lang] ?? "—"],
        [f.fields.quantity, d.quantity],
        [f.fields.beverage, label(f.beverage, d.beverage)],
        [f.fields.intendedUse, label(f.intendedUse, d.intendedUse)],
        [f.fields.deliveryPeriod, label(f.deliveryPeriod, d.deliveryPeriod)],
        ...(d.comments ? ([[f.fields.comments, d.comments]] as [string, string][]) : []),
      ],
    },
    {
      step: 3,
      rows: [
        [f.fields.country, countries.find((c) => c.code === d.country)?.name ?? "—"],
        [`${f.fields.city} / ${f.fields.postalCode}`, `${d.city} ${d.postalCode}`],
        ...(d.deliveryNotes ? ([[f.fields.deliveryNotes, d.deliveryNotes]] as [string, string][]) : []),
      ],
    },
  ];
  return (
    <div className="space-y-4">
      {sections.map((s) => (
        <div key={s.step} className="rounded-2xl border border-alpine/10 p-5">
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-glacier">{f.steps[s.step]}</p>
            <button type="button" onClick={() => goTo(s.step)} className="min-h-10 rounded-full px-3 text-sm text-orange underline-offset-4 hover:underline">
              {f.edit}
            </button>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,14rem)_1fr]">
            {s.rows.map(([k, val]) => (
              <div key={k} className="contents">
                <dt className="text-mist">{k}</dt>
                <dd className="break-words">{val}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
