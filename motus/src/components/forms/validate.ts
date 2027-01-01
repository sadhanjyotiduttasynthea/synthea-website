import { countryCodes } from "@/content/countries";

export type ErrorCode = "required" | "email" | "phone" | "dialCode" | "quantity" | "url" | "tooLong" | "consent" | "category";

export const rx = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phone: /^[0-9 ()\-.]{4,20}$/,
  url: /^https?:\/\/[^\s]+\.[^\s]+$/i,
};

export function req(v: string, max = 200): ErrorCode | undefined {
  if (!v.trim()) return "required";
  if (v.length > max) return "tooLong";
}
export function opt(v: string, max: number): ErrorCode | undefined {
  if (v.length > max) return "tooLong";
}
export function email(v: string): ErrorCode | undefined {
  if (!v.trim()) return "required";
  if (v.length > 254 || !rx.email.test(v.trim())) return "email";
}
export function quantity(v: string): ErrorCode | undefined {
  if (!v.trim()) return "required";
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 10000) return "quantity";
}
export function country(v: string): ErrorCode | undefined {
  if (!countryCodes.includes(v)) return "required";
}
export function oneOf(v: string, list: readonly string[], code: ErrorCode = "required"): ErrorCode | undefined {
  if (!list.includes(v)) return code;
}
