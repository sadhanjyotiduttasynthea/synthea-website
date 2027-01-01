<?php
/**
 * POST /api/waitlist.php — adds (or updates) a waiting-list registration.
 * The same email registering again updates the existing entry.
 */

declare(strict_types=1);
require __DIR__ . '/_lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    send_json(405, ['ok' => false, 'message' => 'Method not allowed.'], ['Allow: POST']);
}
$d = read_json_body();
$lang = lang_of($d);
$msg = $lang === 'fr'
    ? ['verify' => 'Cette demande n’a pas pu être vérifiée.', 'unavailable' => 'La liste d’attente est momentanément indisponible. Merci de réessayer plus tard.', 'rate' => 'Trop de demandes. Merci de patienter quelques minutes.', 'fix' => 'Merci de vérifier les champs signalés.', 'error' => 'Votre inscription n’a pas pu être enregistrée. Merci de réessayer plus tard.']
    : ['verify' => 'This request could not be verified.', 'unavailable' => 'The waiting list is temporarily unavailable. Please try again later.', 'rate' => 'Too many requests. Please wait a few minutes.', 'fix' => 'Please check the highlighted fields.', 'error' => 'We could not save your registration. Please try again later.'];

if (!same_origin()) {
    send_json(403, ['ok' => false, 'message' => $msg['verify']]);
}
if (!motus_db_configured()) {
    send_json(503, ['ok' => false, 'message' => $msg['unavailable']]);
}
try {
    $wait = rate_limited('waitlist', 5, 3600);
} catch (Throwable $ex) {
    error_log('[motus] DB error: ' . $ex->getMessage());
    send_json(503, ['ok' => false, 'message' => $msg['unavailable']]);
}
if ($wait > 0) {
    send_json(429, ['ok' => false, 'message' => $msg['rate']], ['Retry-After: ' . $wait]);
}
if (bot_check($d)) {
    send_json(200, ['ok' => true]);
}

$name = str_field($d, 'name', 120);
$email = str_field($d, 'email', 254);
$country = strtoupper(str_field($d, 'country', 2));
$category = str_field($d, 'category', 20);
$use = str_field($d, 'intendedUse', 20);
$qty = filter_var($d['quantity'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10000]]);
$consent = ($d['consent'] ?? false) === true;
$marketing = ($d['marketing'] ?? false) === true;

$errors = [];
if ($name === '') {
    $errors['name'] = 'required';
} elseif (slen($name) > 120) {
    $errors['name'] = 'tooLong';
}
if (!valid_email($email)) {
    $errors['email'] = $email === '' ? 'required' : 'email';
}
if (!in_array($country, MOTUS_COUNTRIES, true)) {
    $errors['country'] = 'required';
}
if (!in_array($category, MOTUS_CATEGORIES, true)) {
    $errors['category'] = 'category';
}
if ($qty === false) {
    $errors['quantity'] = 'quantity';
}
if (!in_array($use, MOTUS_USES, true)) {
    $errors['intendedUse'] = 'required';
}
if (!$consent) {
    $errors['consent'] = 'consent';
}
if ($errors) {
    send_json(422, ['ok' => false, 'message' => $msg['fix'], 'fieldErrors' => $errors]);
}

try {
    $pdo = db();
    $ts = now();
    $st = $pdo->prepare('SELECT id, reference FROM motus_waitlist WHERE email = ?');
    $st->execute([$email]);
    $existing = $st->fetch();
    if ($existing) {
        $ref = $existing['reference'];
        $pdo->prepare("UPDATE motus_waitlist SET updated_at=?, lang=?, name=?, country=?, category=?, quantity=?, intended_use=?, marketing_consent=?, consent_at=?, status=IF(status='unsubscribed','waiting',status) WHERE id=?")
            ->execute([$ts, $lang, $name, $country, $category, $qty, $use, $marketing ? 1 : 0, $ts, $existing['id']]);
    } else {
        $ref = new_reference('MTW', 'motus_waitlist');
        $pdo->prepare('INSERT INTO motus_waitlist (reference, created_at, updated_at, lang, name, email, country, category, quantity, intended_use, marketing_consent, consent_at, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$ref, $ts, $ts, $lang, $name, $email, $country, $category, $qty, $use, $marketing ? 1 : 0, $ts, 'waiting']);
    }
} catch (Throwable $ex) {
    error_log('[motus] Could not store waitlist entry: ' . $ex->getMessage());
    send_json(500, ['ok' => false, 'message' => $msg['error']]);
}

$c = motus_config();
$first = trim((string) strtok($name, ' '));
$first = function_exists('mb_substr') ? mb_substr($first, 0, 40) : substr($first, 0, 40);
if ($lang === 'fr') {
    $subject = 'Vous êtes sur la liste d’attente MOTUS';
    $body = "Bonjour $first,\n\nMerci de votre intérêt pour MOTUS. Vous êtes inscrit(e) sur notre liste d’attente.\n\nMOTUS est commercialisé en séries limitées : nous vous informerons des prochaines disponibilités. Aucun paiement n’est demandé.\n\nPour vous désinscrire ou demander la suppression de vos données, répondez simplement à cet e-mail.\n\nL’équipe MOTUS by Synthea";
    $title = 'Inscription confirmée';
} else {
    $subject = 'You are on the MOTUS waiting list';
    $body = "Hello $first,\n\nThank you for your interest in MOTUS. You are now on our waiting list.\n\nMOTUS is released in limited batches — we will keep you updated about upcoming availability. No payment is required.\n\nTo unsubscribe or have your data deleted, simply reply to this email.\n\nThe MOTUS by Synthea team";
    $title = 'You are on the list';
}
try {
    send_mail($email, $subject, $body . "\n", email_html($title, '<p style="white-space:pre-line;margin:0">' . e($body) . '</p>', $lang), (string) $c['admin_email']);
} catch (Throwable $ex) {
    error_log('[motus] Waitlist confirmation failed: ' . $ex->getMessage());
}
$adminText = "New MOTUS waiting-list registration\n\nReference: $ref\nName: $name\nEmail: $email\nCountry: $country\nCategory: $category\nEstimated quantity: $qty\nIntended use: $use\nMarketing consent: " . ($marketing ? 'yes' : 'no') . "\nLanguage: $lang\n";
try {
    send_mail((string) $c['admin_email'], "[MOTUS] Waiting list $ref — $name × $qty", $adminText, email_html('New waiting-list registration', '<p style="white-space:pre-line;margin:0">' . e($adminText) . '</p>', 'en'), $email);
} catch (Throwable $ex) {
    error_log('[motus] Waitlist admin notification failed: ' . $ex->getMessage());
}

send_json(200, ['ok' => true]);
