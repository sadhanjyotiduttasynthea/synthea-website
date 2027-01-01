import type { Locale } from "@/i18n/config";
import { site } from "./site";

/**
 * Legal texts (EN/FR). Fields that Synthea must still provide are rendered
 * with a visible "to be completed" marker — review before launch.
 */
export const LEGAL_UPDATED = "2027-01-01";

function Missing({ lang }: { lang: Locale }) {
  return <em className="rounded bg-orange/15 px-1.5 text-orange">{lang === "fr" ? "à compléter" : "to be completed"}</em>;
}
const v = (value: string | null, lang: Locale) => value ?? <Missing lang={lang} />;

export function PrivacyText({ lang }: { lang: Locale }) {
  const email = <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>;
  const { requests, waitlist } = site.retentionMonths;
  if (lang === "fr")
    return (
      <>
        <p>
          Cette politique explique comment {site.legal.company} (« Synthea », « nous ») traite les données personnelles collectées sur le site MOTUS
          ({site.url}), conformément au RGPD et à la loi Informatique et Libertés.
        </p>
        <h2>1. Responsable du traitement</h2>
        <p>
          {site.legal.company}, {site.legal.address}. Contact : {email}.
        </p>
        <h2>2. Données collectées</h2>
        <ul>
          <li>Demandes de précommande : catégorie de client, prénom, nom, e-mail, téléphone, organisation, fonction et site web (le cas échéant), produit, quantité, boisson, utilisation prévue, période de livraison, commentaires, pays, ville, code postal et instructions de livraison.</li>
          <li>Liste d’attente : nom, e-mail, pays, catégorie de client, quantité estimée et utilisation prévue.</li>
          <li>Vos choix de consentement et la date de votre demande.</li>
          <li>Données techniques : une empreinte irréversible (hachage) de votre adresse IP est conservée brièvement pour limiter les abus ; l’adresse IP elle-même n’est pas enregistrée.</li>
        </ul>
        <p>Ce site n’utilise ni cookies publicitaires, ni outils de mesure d’audience tiers.</p>
        <h2>3. Finalités et bases légales</h2>
        <ul>
          <li>Traiter votre demande de précommande et vous recontacter lorsque des unités sont disponibles — mesures précontractuelles (art. 6.1.b RGPD).</li>
          <li>Vous informer des disponibilités (liste d’attente) — votre consentement (art. 6.1.a).</li>
          <li>Vous envoyer les actualités MOTUS — uniquement si vous avez coché la case facultative (art. 6.1.a), retirable à tout moment.</li>
          <li>Protéger le site contre le spam et les abus — notre intérêt légitime (art. 6.1.f).</li>
        </ul>
        <h2>4. Destinataires et sous-traitants</h2>
        <p>
          Vos données sont accessibles uniquement aux personnes habilitées de Synthea. Elles sont hébergées par notre hébergeur ({site.legal.host.name})
          et les e-mails sont envoyés via notre service de messagerie. Nous ne vendons pas vos données.
        </p>
        <h2>5. Durées de conservation</h2>
        <ul>
          <li>Demandes de précommande : {requests} mois après notre dernier échange, sauf commande confirmée (durées légales applicables ensuite).</li>
          <li>Liste d’attente : {waitlist} mois après l’inscription, ou jusqu’à votre désinscription.</li>
          <li>Empreintes techniques anti-abus : quelques heures.</li>
        </ul>
        <h2>6. Vos droits</h2>
        <p>
          Vous disposez des droits d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité, ainsi que du droit de retirer votre
          consentement à tout moment. Pour les exercer, ou pour demander la suppression de votre demande, écrivez à {email}. Vous pouvez introduire une
          réclamation auprès de la CNIL (<a href="https://www.cnil.fr">www.cnil.fr</a>).
        </p>
        <h2>7. Sécurité</h2>
        <p>Le site est servi en HTTPS, les formulaires sont validés côté serveur et l’accès à l’administration est protégé par authentification.</p>
      </>
    );
  return (
    <>
      <p>
        This policy explains how {site.legal.company} (“Synthea”, “we”) processes personal data collected on the MOTUS website ({site.url}), in line with the
        GDPR and the French Data Protection Act.
      </p>
      <h2>1. Data controller</h2>
      <p>
        {site.legal.company}, {site.legal.address}. Contact: {email}.
      </p>
      <h2>2. Data we collect</h2>
      <ul>
        <li>Pre-order requests: customer category, first and last name, email, telephone, organisation, role and website (when applicable), product, quantity, beverage, intended use, delivery period, comments, country, city, postal code and delivery instructions.</li>
        <li>Waiting list: name, email, country, customer category, estimated quantity and intended use.</li>
        <li>Your consent choices and the date of your request.</li>
        <li>Technical data: an irreversible hash of your IP address is kept briefly to limit abuse; the IP address itself is not stored.</li>
      </ul>
      <p>This website does not use advertising cookies or third-party analytics.</p>
      <h2>3. Purposes and legal bases</h2>
      <ul>
        <li>Handling your pre-order request and contacting you when units are available — steps prior to a contract (Art. 6(1)(b) GDPR).</li>
        <li>Updating you about availability (waiting list) — your consent (Art. 6(1)(a)).</li>
        <li>Sending MOTUS news — only if you tick the optional box (Art. 6(1)(a)); you can withdraw at any time.</li>
        <li>Protecting the website against spam and abuse — our legitimate interest (Art. 6(1)(f)).</li>
      </ul>
      <h2>4. Recipients and processors</h2>
      <p>
        Your data is only accessible to authorised Synthea staff. It is hosted by our hosting provider ({site.legal.host.name}) and emails are sent through our
        email service. We do not sell your data.
      </p>
      <h2>5. Retention</h2>
      <ul>
        <li>Pre-order requests: {requests} months after our last exchange, unless an order is confirmed (statutory retention periods then apply).</li>
        <li>Waiting list: {waitlist} months after registration, or until you unsubscribe.</li>
        <li>Technical anti-abuse hashes: a few hours.</li>
      </ul>
      <h2>6. Your rights</h2>
      <p>
        You have the right to access, rectify and erase your data, to restrict or object to processing, to data portability, and to withdraw consent at any
        time. To exercise these rights, or to have your request deleted, email {email}. You may lodge a complaint with the CNIL (
        <a href="https://www.cnil.fr">www.cnil.fr</a>).
      </p>
      <h2>7. Security</h2>
      <p>The website is served over HTTPS, forms are validated on the server and the administration area is protected by authentication.</p>
    </>
  );
}

export function LegalNoticeText({ lang }: { lang: Locale }) {
  const l = site.legal;
  const fr = lang === "fr";
  return (
    <>
      <h2>{fr ? "Éditeur du site" : "Website publisher"}</h2>
      <ul>
        <li>{fr ? "Société" : "Company"} : {l.company}</li>
        <li>{fr ? "Forme juridique" : "Legal form"} : {v(l.legalForm, lang)}</li>
        <li>{fr ? "Capital social" : "Share capital"} : {v(l.shareCapital, lang)}</li>
        <li>SIREN / RCS : {v(l.registration, lang)}</li>
        <li>{fr ? "N° de TVA" : "VAT number"} : {v(l.vatNumber, lang)}</li>
        <li>{fr ? "Siège" : "Registered office"} : {l.address}</li>
        <li>E-mail : <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a></li>
        <li>{fr ? "Directeur de la publication" : "Publication director"} : {l.publicationDirector}</li>
      </ul>
      <h2>{fr ? "Hébergement" : "Hosting"}</h2>
      <p>
        {l.host.name}, {l.host.address}
      </p>
      <h2>{fr ? "Propriété intellectuelle" : "Intellectual property"}</h2>
      <p>
        {fr
          ? "La marque MOTUS, les contenus, visuels, vidéos et le code de ce site sont la propriété de Synthea Advanced Technologies, sauf mention contraire. Toute reproduction sans autorisation écrite est interdite."
          : "The MOTUS brand and the content, images, videos and code of this website belong to Synthea Advanced Technologies unless stated otherwise. Any reproduction without written permission is prohibited."}
      </p>
      <h2>{fr ? "Droit applicable" : "Applicable law"}</h2>
      <p>{fr ? "Le présent site est soumis au droit français." : "This website is governed by French law."}</p>
    </>
  );
}

export function TermsText({ lang }: { lang: Locale }) {
  if (lang === "fr")
    return (
      <>
        <p>Les présentes conditions encadrent les demandes de précommande envoyées via le site MOTUS.</p>
        <h2>1. Nature de la demande</h2>
        <p>
          Une demande de précommande est une manifestation d’intérêt sans engagement. Elle ne constitue ni une commande ferme, ni un contrat de vente, et
          aucun paiement n’est demandé à ce stade.
        </p>
        <h2>2. Séries limitées et disponibilité</h2>
        <p>
          MOTUS est commercialisé en séries limitées. L’envoi d’une demande ne garantit pas une disponibilité immédiate ni une quantité donnée. Les demandes
          sont traitées selon les disponibilités de chaque série.
        </p>
        <h2>3. Prix, livraison et paiement</h2>
        <p>
          Le prix, les frais et délais de livraison, les pays desservis et les modalités de paiement vous seront communiqués avant toute confirmation de
          commande. Une commande n’est conclue qu’après votre acceptation expresse de ces conditions.
        </p>
        <h2>4. Caractéristiques du produit</h2>
        <p>Les caractéristiques techniques non encore confirmées seront communiquées avant la finalisation de la commande.</p>
        <h2>5. Modification ou annulation</h2>
        <p>Vous pouvez modifier ou retirer votre demande à tout moment en nous écrivant. Synthea peut également refuser ou clôturer une demande.</p>
        <h2>6. Contact</h2>
        <p>
          <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
        </p>
      </>
    );
  return (
    <>
      <p>These terms apply to pre-order requests sent through the MOTUS website.</p>
      <h2>1. Nature of the request</h2>
      <p>A pre-order request is a non-binding expression of interest. It is not a firm order or a sales contract, and no payment is required at this stage.</p>
      <h2>2. Limited batches and availability</h2>
      <p>
        MOTUS is released in limited batches. Submitting a request does not guarantee immediate availability or a given quantity. Requests are handled according
        to the availability of each batch.
      </p>
      <h2>3. Price, delivery and payment</h2>
      <p>
        Pricing, delivery costs and times, delivery countries and payment arrangements will be communicated before any order is confirmed. An order is only
        concluded once you have expressly accepted these conditions.
      </p>
      <h2>4. Product characteristics</h2>
      <p>Technical specifications that are not yet confirmed will be communicated before the order is finalised.</p>
      <h2>5. Changes and cancellation</h2>
      <p>You may change or withdraw your request at any time by writing to us. Synthea may also decline or close a request.</p>
      <h2>6. Contact</h2>
      <p>
        <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
      </p>
    </>
  );
}
