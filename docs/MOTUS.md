# MOTUS by Synthea — motus.syntheatech.com

MOTUS is a separate Next.js app in [`motus/`](../motus), built as static files plus a PHP/MySQL backend so it
runs on the Hostinger **Premium** plan, exactly like the main Synthea site.

```
motus/
  src/app/[lang]/...       Pages (EN + FR): home, product, pre-order, waiting list, legal
  src/i18n/en.ts, fr.ts    ALL website text (same structure in both languages)
  src/content/products.ts  Product catalogue + specifications (null = "to be confirmed")
  src/content/site.ts      Brand, contact email, legal details (null = "to be completed")
  public/media/            Optimised images and videos (regenerate with node scripts/optimize-media.mjs)
  public/api/              PHP backend: preorder.php, waitlist.php, _lib.php (DB, email, security)
  public/admin/index.php   Administration dashboard
```

## How it is deployed

The existing GitHub Action (`.github/workflows/deploy-hostinger.yml`) builds **both** sites on every push to
`main` and publishes them to the `hostinger-deploy` branch: the Synthea site at the root and MOTUS in a
`motus/` folder. Hostinger's Git deployment puts that into `public_html`, so MOTUS lands in
`public_html/motus` — the default folder for a `motus` subdomain. `syntheatech.com/motus/` redirects to the
subdomain.

## One-time setup on Hostinger (about 15 minutes)

1. **Subdomain** — hPanel → your syntheatech.com website → **Domains → Subdomains** → create `motus`.
   Keep the folder Hostinger suggests: **`public_html/motus`**.
2. **SSL** — **Security → SSL** → install the free certificate for `motus.syntheatech.com`.
3. **Database** — **Databases → Management** → create a database (e.g. `motus`) with a user and a strong
   password. Note the full database name and user (they start with `u…_`).
4. **Config file** — fill in [`deploy/motus-config.example.php`](../deploy/motus-config.example.php),
   save it as `motus-config.php` and upload it with File Manager to the folder **above** `public_html`
   (next to `synthea-contact-config.php`). Set a long random `setup_token`.
5. **Admin account** — open `https://motus.syntheatech.com/admin/`, enter the setup token, your email and a
   password (12+ characters). Tables are created automatically.
6. **Test** — submit a real pre-order and a waiting-list registration, check both confirmation emails and
   the notification to `admin_email`, see them in the admin, then delete the test entries there.

## Managing pre-orders, stock and batches (admin)

| Page | What you do there |
| --- | --- |
| Dashboard | Total demand, units requested, waiting list, potential partners, by status / category / country |
| Pre-orders | Search and filter (status, category, country, batch, partner leads, marketing consent); open a request to change its status, assign a batch, add notes or delete it |
| Waiting list | Search, filter, update status, delete |
| Batches | Create batches (identifier, product, available quantity, release date when confirmed, status). Shows pending / confirmed units and what remains. Batches are internal — nothing is shown publicly (no scarcity messages or countdowns) |
| Export CSV | On the pre-order and waiting-list pages (respects the current filters) |
| Data & privacy | Retention cleanup and GDPR erasure by email |

Statuses: New request → Waiting list → Contacted → Awaiting confirmation → Confirmed → Preparing shipment →
Shipped (or Cancelled). "Potential partner" is set automatically for organisations, 10+ units, or retail /
events / gifting use, and can be changed by hand.

## Editing content

- **Text (EN + FR):** `motus/src/i18n/en.ts` and `fr.ts` — keep the same keys in both.
- **Specifications:** `motus/src/content/products.ts` → replace `value: null` with
  `{ en: "…", fr: "…" }` once verified.
- **Legal details:** `motus/src/content/site.ts` → `legal` (legal form, SIREN/RCS, capital, VAT).
- **New product:** add it to `products.ts` (and to `MOTUS_PRODUCTS` in `motus/public/api/_lib.php` if it can
  be pre-ordered). Its page is generated at `/en/products/<slug>/` and `/fr/products/<slug>/`.
- **New language:** copy `en.ts` to e.g. `de.ts`, translate, and add it in `src/i18n/config.ts`.
- **Images:** put originals in `motus/assets-src/` and run `node scripts/optimize-media.mjs` (in `motus/`).

## Local development

```bash
cd motus && npm install && npm run dev
```

Build and preview with PHP (forms need a database — put a test `motus-config.php` in `out/api/`, which is
blocked from the web):

```bash
cd motus && npm run build && npm run preview
```

## What is not invented

No prices, specifications, certifications, delivery times, stock figures or countdowns are shown. Values not
yet confirmed appear as "To be confirmed" / "À confirmer". Legal fields that are missing are highlighted on
the legal notice page.
