/** Brand-level configuration. Legal fields left null are flagged on legal pages. */
export const site = {
  name: "MOTUS by Synthea",
  brand: "MOTUS",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://motus.syntheatech.com").replace(/\/$/, ""),
  parent: { name: "Synthea Advanced Technologies", url: "https://syntheatech.com" },
  /** Public contact address for MOTUS (shown in the footer and legal pages). */
  contactEmail: "sadhan-jyoti.dutta@syntheatech.com",
  legal: {
    company: "Synthea Advanced Technologies",
    address: "La Pépinière Genopole, 4 Rue Pierre Fontaine, 91058 Évry-Courcouronnes, France",
    legalForm: null as string | null,
    registration: null as string | null,
    shareCapital: null as string | null,
    vatNumber: null as string | null,
    publicationDirector: "Sadhan Jyoti Dutta, PhD",
    host: { name: "Hostinger International Ltd.", address: "61 Lordou Vironos Street, 6023 Larnaca, Cyprus" },
  },
  /** Retention periods stated in the privacy policy (must match the admin config). */
  retentionMonths: { requests: 36, waitlist: 24 },
};
