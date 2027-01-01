"use client";

import { useId } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

const base =
  "block w-full rounded-xl border bg-obsidian/60 px-4 text-[0.98rem] text-alpine placeholder:text-mist/70 transition-colors focus:border-orange focus:outline-none";

type Common = {
  label: string;
  error?: string;
  required?: boolean;
  optionalLabel: string;
  hint?: string;
  className?: string;
};

export function FieldShell({ id, label, error, required, optionalLabel, hint, className, children }: Common & { id: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-alpine/90">
        {label}{" "}
        {required ? <span className="text-orange" aria-hidden>*</span> : <span className="font-normal text-mist">({optionalLabel})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-mist">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-sm text-orange">
          <AlertCircle aria-hidden className="size-4 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

function described(id: string, error?: string, hint?: string) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

export function TextInput({
  value,
  onChange,
  type = "text",
  autoComplete,
  inputMode,
  placeholder,
  maxLength,
  name,
  ...c
}: Common & {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  maxLength?: number;
  name: string;
}) {
  const id = useId();
  return (
    <FieldShell id={id} {...c}>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-required={c.required || undefined}
        aria-invalid={c.error ? true : undefined}
        aria-describedby={described(id, c.error, c.hint)}
        className={cn(base, "min-h-12", c.error ? "border-orange" : "border-alpine/15")}
      />
    </FieldShell>
  );
}

export function TextArea({ value, onChange, placeholder, name, maxLength, ...c }: Common & { value: string; onChange: (v: string) => void; placeholder?: string; name: string; maxLength?: number }) {
  const id = useId();
  return (
    <FieldShell id={id} {...c}>
      <textarea
        id={id}
        name={name}
        rows={4}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-required={c.required || undefined}
        aria-invalid={c.error ? true : undefined}
        aria-describedby={described(id, c.error, c.hint)}
        className={cn(base, "resize-y py-3 leading-relaxed", c.error ? "border-orange" : "border-alpine/15")}
      />
    </FieldShell>
  );
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  name,
  autoComplete,
  ...c
}: Common & { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder: string; name: string; autoComplete?: string }) {
  const id = useId();
  return (
    <FieldShell id={id} {...c}>
      <div className="relative">
        <select
          id={id}
          name={name}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          aria-required={c.required || undefined}
          aria-invalid={c.error ? true : undefined}
          aria-describedby={described(id, c.error, c.hint)}
          className={cn(base, "min-h-12 appearance-none pr-10", c.error ? "border-orange" : "border-alpine/15")}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-mist">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>
    </FieldShell>
  );
}

export function Check({ checked, onChange, children, error, name }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string; name: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer gap-3 text-sm leading-relaxed text-alpine/80">
        <input
          id={id}
          name={name}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#FF793F]"
        />
        <span>{children}</span>
      </label>
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-sm text-orange">
          <AlertCircle aria-hidden className="size-4" /> {error}
        </p>
      )}
    </div>
  );
}

/** Honeypot field: hidden from people and assistive technology. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute left-[-10000px] h-px w-px overflow-hidden">
      <label>
        Company website
        <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} name="company_site" />
      </label>
    </div>
  );
}
