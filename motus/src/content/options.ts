/**
 * Option values shared by the forms and public/api (PHP mirrors these lists).
 * Labels come from the dictionaries.
 */
export const categories = ["individual", "business", "association", "club", "research", "retailer", "other"] as const;
export const beverages = ["coffee", "tea", "both"] as const;
export const deliveryPeriods = ["asap", "1-3m", "3-6m", "6m+", "flexible"] as const;
export const intendedUses = [
  "personal", "hiking", "camping", "travel", "office", "sports",
  "club", "research", "gifting", "events", "retail", "other",
] as const;

export type Category = (typeof categories)[number];
export const organizationCategories: Category[] = ["business", "association", "club", "research", "retailer", "other"];
