<?php
/**
 * POST /api/preorder.php — receives a MOTUS pre-order request (JSON),
 * validates it, stores it in MySQL, emails the customer a confirmation and
 * notifies the MOTUS administrator.
 */

declare(strict_types=1);
require __DIR__ . '/_lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    send_json(405, ['ok' => false, 'message' => 'Method not allowed.'], ['Allow: POST']);
}
$d = read_json_body();
$lang = lang_of($d);
$msg = [
    'en' => [
        'verify' => 'This request could not be verified.',
        'unavailable' => 'Pre-orders are temporarily unavailable. Please try again later or contact us by email.',
        'rate' => 'Too many requests. Please wait a few minutes and try again.',
        'fix' => 'Please check the highlighted fields.',
        'error' => 'We could not save your request. Please try again later.',
    ],
    'fr' => [
        'verify' => 'Cette demande n’a pas pu être vérifiée.',
        'unavailable' => 'Les précommandes sont momentanément indisponibles. Merci de réessayer plus tard ou de nous écrire.',
        'rate' => 'Trop de demandes. Merci de patienter quelques minutes avant de réessayer.',
        'fix' => 'Merci de vérifier les champs signalés.',
        'error' => 'Votre demande n’a pas pu être enregistrée. Merci de réessayer plus tard.',
    ],
][$lang];

if (!same_origin()) {
    send_json(403, ['ok' => false, 'message' => $msg['verify']]);
}
if (!motus_db_configured()) {
    error_log('[motus] Database not configured');
    send_json(503, ['ok' => false, 'message' => $msg['unavailable']]);
}

try {
    $wait = rate_limited('preorder', 5, 3600);
} catch (Throwable $ex) {
    error_log('[motus] DB error: ' . $ex->getMessage());
    send_json(503, ['ok' => false, 'message' => $msg['unavailable']]);
}
if ($wait > 0) {
    send_json(429, ['ok' => false, 'message' => $msg['rate']], ['Retry-After: ' . $wait]);
}

// Bots: silently pretend success, store nothing.
if (bot_check($d)) {
    send_json(200, ['ok' => true, 'reference' => 'MTS-' . strtoupper(bin2hex(random_bytes(2))) . '-' . strtoupper(bin2hex(random_bytes(2)))]);
}

/* ---------------- validation (mirrors the browser rules) ---------------- */
$f = [
    'category' => str_field($d, 'category', 20),
    'firstName' => str_field($d, 'firstName', 80),
    'lastName' => str_field($d, 'lastName', 80),
    'email' => str_field($d, 'email', 254),
    'dialCountry' => strtoupper(str_field($d, 'dialCountry', 2)),
    'phone' => str_field($d, 'phone', 30),
    'organization' => str_field($d, 'organization', 160),
    'role' => str_field($d, 'role', 120),
    'website' => str_field($d, 'website', 200),
    'product' => str_field($d, 'product', 60),
    'beverage' => str_field($d, 'beverage', 10),
    'intendedUse' => str_field($d, 'intendedUse', 20),
    'deliveryPeriod' => str_field($d, 'deliveryPeriod', 12),
    'comments' => str_field($d, 'comments', 2000),
    'country' => strtoupper(str_field($d, 'country', 2)),
    'city' => str_field($d, 'city', 100),
    'postalCode' => str_field($d, 'postalCode', 20),
    'deliveryNotes' => str_field($d, 'deliveryNotes', 500),
];
$quantity = filter_var($d['quantity'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10000]]);
$dial = preg_replace('/\D/', '', str_field($d, 'dialCode', 6));
$terms = ($d['terms'] ?? false) === true;
$marketing = ($d['marketing'] ?? false) === true;

$errors = [];
$need = function (string $k, int $max) use (&$errors, $f) {
    if ($f[$k] === '') {
        $errors[$k] = 'required';
    } elseif (slen($f[$k]) > $max) {
        $errors[$k] = 'tooLong';
    }
};
$maxOnly = function (string $k, int $max) use (&$errors, $f) {
    if (slen($f[$k]) > $max) {
        $errors[$k] = 'tooLong';
    }
};
if (!in_array($f['category'], MOTUS_CATEGORIES, true)) {
    $errors['category'] = 'category';
}
$need('firstName', 80);
$need('lastName', 80);
if (!valid_email($f['email'])) {
    $errors['email'] = $f['email'] === '' ? 'required' : 'email';
}
if (!in_array($f['dialCountry'], MOTUS_COUNTRIES, true) || $dial === '') {
    $errors['dialCountry'] = 'dialCode';
}
if ($f['phone'] === '') {
    $errors['phone'] = 'required';
} elseif (!preg_match('/^[0-9 ()\-.]{4,20}$/', $f['phone'])) {
    $errors['phone'] = 'phone';
}
if (in_array($f['category'], MOTUS_ORG_CATEGORIES, true)) {
    $need('organization', 160);
} else {
    $maxOnly('organization', 160);
}
$maxOnly('role', 120);
if ($f['website'] !== '' && !preg_match('~^https?://[^\s]+\.[^\s]+$~i', $f['website'])) {
    $errors['website'] = 'url';
}
if (!array_key_exists($f['product'], MOTUS_PRODUCTS)) {
    $errors['product'] = 'required';
}
if ($quantity === false) {
    $errors['quantity'] = 'quantity';
}
foreach ([['beverage', MOTUS_BEVERAGES], ['intendedUse', MOTUS_USES], ['deliveryPeriod', MOTUS_PERIODS]] as [$k, $list]) {
    if (!in_array($f[$k], $list, true)) {
        $errors[$k] = 'required';
    }
}
$maxOnly('comments', 2000);
if (!in_array($f['country'], MOTUS_COUNTRIES, true)) {
    $errors['country'] = 'required';
}
$need('city', 100);
$need('postalCode', 20);
$maxOnly('deliveryNotes', 500);
if (!$terms) {
    $errors['terms'] = 'consent';
}
if ($errors) {
    send_json(422, ['ok' => false, 'message' => $msg['fix'], 'fieldErrors' => $errors]);
}

$partnerLead = $f['category'] !== 'individual' || $quantity >= 10 || in_array($f['intendedUse'], ['retail', 'events', 'gifting'], true);

/* ---------------- store ---------------- */
try {
    $ref = new_reference('MTS', 'motus_preorders');
    $st = db()->prepare('INSERT INTO motus_preorders
        (reference, created_at, updated_at, lang, category, first_name, last_name, email, phone_dial, phone, organization, role, website,
         product, quantity, beverage, intended_use, delivery_period, comments, country, city, postal_code, delivery_notes,
         marketing_consent, terms_accepted_at, status, is_partner_lead)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $ts = now();
    $st->execute([
        $ref, $ts, $ts, $lang, $f['category'], $f['firstName'], $f['lastName'], $f['email'], '+' . $dial, $f['phone'],
        $f['organization'] ?: null, $f['role'] ?: null, $f['website'] ?: null,
        $f['product'], $quantity, $f['beverage'], $f['intendedUse'], $f['deliveryPeriod'], $f['comments'] ?: null,
        $f['country'], $f['city'], $f['postalCode'], $f['deliveryNotes'] ?: null,
        $marketing ? 1 : 0, $ts, 'new', $partnerLead ? 1 : 0,
    ]);
} catch (Throwable $ex) {
    error_log('[motus] Could not store pre-order: ' . $ex->getMessage());
    send_json(500, ['ok' => false, 'message' => $msg['error']]);
}

/* ---------------- emails (failures are logged, the request is already stored) ---------------- */
$c = motus_config();
$productName = MOTUS_PRODUCTS[$f['product']][$lang];
$first = function_exists('mb_substr') ? mb_substr($f['firstName'], 0, 40) : substr($f['firstName'], 0, 40);

if ($lang === 'fr') {
    $subject = "Votre demande de précommande MOTUS — $ref";
    $lines = [
        "Bonjour $first,",
        '',
        'Merci pour votre demande de précommande MOTUS. Nous l’avons bien reçue.',
        '',
        "Référence : $ref",
        "Produit : $productName",
        "Quantité : $quantity",
        '',
        'À savoir :',
        '• MOTUS est commercialisé en séries limitées.',
        '• Nous vous contacterons dès que des unités seront disponibles.',
        '• Le prix, la livraison et les modalités de paiement vous seront communiqués avant la confirmation finale.',
        '• L’envoi d’une demande ne garantit pas une disponibilité immédiate.',
        '• Aucun paiement n’est demandé à ce stade.',
        '',
        'Pour toute question, répondez simplement à cet e-mail.',
        '',
        'L’équipe MOTUS by Synthea',
    ];
    $title = 'Demande reçue';
} else {
    $subject = "Your MOTUS pre-order request — $ref";
    $lines = [
        "Hello $first,",
        '',
        'Thank you for your MOTUS pre-order request. We have received it.',
        '',
        "Reference: $ref",
        "Product: $productName",
        "Quantity: $quantity",
        '',
        'Good to know:',
        '• MOTUS is being released in limited batches.',
        '• We will contact you when units become available.',
        '• Pricing, delivery and payment arrangements will be communicated before final order confirmation.',
        '• Submitting a request does not guarantee immediate availability.',
        '• No payment is required at this stage.',
        '',
        'If you have any questions, simply reply to this email.',
        '',
        'The MOTUS by Synthea team',
    ];
    $title = 'Request received';
}
$text = implode("\n", $lines) . "\n";
$html = email_html($title, '<p style="white-space:pre-line;margin:0">' . e(implode("\n", $lines)) . '</p>', $lang);
try {
    send_mail($f['email'], $subject, $text, $html, (string) $c['admin_email']);
} catch (Throwable $ex) {
    error_log('[motus] Customer confirmation failed: ' . $ex->getMessage());
}

$rows = [
    'Reference' => $ref,
    'Category' => $f['category'],
    'Name' => $f['firstName'] . ' ' . $f['lastName'],
    'Email' => $f['email'],
    'Phone' => '+' . $dial . ' ' . $f['phone'],
    'Organisation' => $f['organization'] ?: '—',
    'Role' => $f['role'] ?: '—',
    'Website' => $f['website'] ?: '—',
    'Product' => MOTUS_PRODUCTS[$f['product']]['en'],
    'Quantity' => (string) $quantity,
    'Beverage' => $f['beverage'],
    'Intended use' => $f['intendedUse'],
    'Delivery period' => $f['deliveryPeriod'],
    'Country' => country_name($f['country'], 'en') . ' (' . $f['country'] . ')',
    'City / postal code' => $f['city'] . ' ' . $f['postalCode'],
    'Delivery notes' => $f['deliveryNotes'] ?: '—',
    'Comments' => $f['comments'] ?: '—',
    'Marketing consent' => $marketing ? 'yes' : 'no',
    'Potential partner' => $partnerLead ? 'yes' : 'no',
    'Language' => $lang,
];
$adminText = "New MOTUS pre-order request\n\n";
$adminHtml = '<table cellpadding="6" style="border-collapse:collapse;font-size:14px;color:#F5F5F3">';
foreach ($rows as $k => $val) {
    $adminText .= "$k: $val\n";
    $adminHtml .= '<tr><td style="color:#9AA3AD;border-bottom:1px solid #2C3137;vertical-align:top">' . e($k) . '</td><td style="border-bottom:1px solid #2C3137;white-space:pre-wrap">' . e($val) . '</td></tr>';
}
$adminHtml .= '</table><p style="margin-top:20px"><a href="' . e(rtrim((string) $c['site_url'], '/')) . '/admin/" style="color:#FF793F">Open the MOTUS admin</a></p>';
$label = $partnerLead ? 'Group/partner' : 'Pre-order';
try {
    send_mail((string) $c['admin_email'], "[MOTUS] $label request $ref — {$f['firstName']} {$f['lastName']} × $quantity", $adminText, email_html('New pre-order request', $adminHtml, 'en'), $f['email']);
} catch (Throwable $ex) {
    error_log('[motus] Admin notification failed: ' . $ex->getMessage());
}

send_json(200, ['ok' => true, 'reference' => $ref]);
