import { en, type Dictionary } from "./en";
import { fr } from "./fr";

/** Supported languages. Add a language here and create its dictionary file. */
export const locales = ["en", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = { en: "English", fr: "Français" };
export const ogLocales: Record<Locale, string> = { en: "en_GB", fr: "fr_FR" };

const dictionaries: Record<Locale, Dictionary> = { en, fr };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getDictionary(lang: string): Dictionary {
  return dictionaries[isLocale(lang) ? lang : defaultLocale];
}

/** Build a path for a language, e.g. path("fr", "/pre-order") → "/fr/pre-order/". */
export function path(lang: Locale, to = "/") {
  const clean = to.replace(/^\/+|\/+$/g, "");
  const [p, hash] = clean.split("#");
  return `/${lang}/${p ? `${p}/` : ""}${hash ? `#${hash}` : ""}`;
}
