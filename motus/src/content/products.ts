/**
 * MOTUS product catalogue — the single source of truth for products shown on
 * the site and offered in the pre-order form.
 *
 * - Only add products that actually exist.
 * - Specifications stay `null` until verified; null values are displayed as
 *   "To be confirmed". Fill in { en, fr } once confirmed.
 * - `orderable` controls whether the product appears in the pre-order form.
 *   Keep the PHP list in public/api/_lib.php (PRODUCTS) in sync.
 */
export type Localized = { en: string; fr: string };

export type Spec = { key: string; label: Localized; value: Localized | null };

export type Product = {
  id: string;
  slug: string;
  name: Localized;
  shortName: string;
  orderable: boolean;
  hero: string;
  gallery: { image: string; alt: Localized }[];
  film?: { src: string; poster: string };
  specs: Spec[];
};

export const products: Product[] = [
  {
    id: "motus-portable",
    slug: "portable-coffee-tea-maker",
    name: { en: "MOTUS Portable Coffee & Tea Maker", fr: "Machine à café et thé portable MOTUS" },
    shortName: "MOTUS",
    orderable: true,
    hero: "engineered-precision",
    gallery: [
      { image: "engineered-precision", alt: { en: "MOTUS on a dark stone pedestal", fr: "MOTUS sur un socle de pierre sombre" } },
      { image: "studio-branding", alt: { en: "MOTUS studio portrait showing the display and ribbed grip", fr: "Portrait studio de MOTUS montrant l’écran et le grip strié" } },
      { image: "backpack-product-reveal", alt: { en: "MOTUS being taken out of a backpack pocket in the mountains", fr: "MOTUS sorti d’une poche de sac à dos en montagne" } },
      { image: "coffee-at-altitude", alt: { en: "MOTUS on a rock at sunset with snowy peaks behind", fr: "MOTUS sur un rocher au coucher du soleil, sommets enneigés en arrière-plan" } },
      { image: "yacht-ritual", alt: { en: "MOTUS on a teak table aboard a yacht", fr: "MOTUS sur une table en teck à bord d’un voilier" } },
    ],
    film: { src: "/media/motus-film.mp4", poster: "/media/film-pour.webp" },
    specs: [
      { key: "dimensions", label: { en: "Dimensions", fr: "Dimensions" }, value: null },
      { key: "weight", label: { en: "Weight", fr: "Poids" }, value: null },
      { key: "capacity", label: { en: "Cup capacity", fr: "Contenance de la tasse" }, value: null },
      { key: "power", label: { en: "Power & charging", fr: "Alimentation & recharge" }, value: null },
      { key: "battery", label: { en: "Battery", fr: "Batterie" }, value: null },
      { key: "heating", label: { en: "Heating", fr: "Chauffe" }, value: null },
      { key: "formats", label: { en: "Compatible formats", fr: "Formats compatibles" }, value: null },
      { key: "materials", label: { en: "Materials", fr: "Matériaux" }, value: null },
      { key: "warranty", label: { en: "Warranty", fr: "Garantie" }, value: null },
    ],
  },
];

export const orderableProducts = products.filter((p) => p.orderable);

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}
