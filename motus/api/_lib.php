<?php
/**
 * MOTUS backend — shared library (PHP 7.4+, MySQL/MariaDB via PDO).
 *
 * Never served directly (api/.htaccess denies files starting with "_").
 * Secrets live in motus-config.php OUTSIDE the web root — see
 * deploy/motus-config.example.php and docs/MOTUS.md.
 */

declare(strict_types=1);

const MOTUS_STATUSES = [
    'new', 'waiting_list', 'contacted', 'awaiting_confirmation',
    'confirmed', 'preparing_shipment', 'shipped', 'cancelled',
];
const MOTUS_WAITLIST_STATUSES = ['waiting', 'contacted', 'converted', 'unsubscribed'];
const MOTUS_BATCH_STATUSES = ['planned', 'open', 'closed'];

const MOTUS_CATEGORIES = ['individual', 'business', 'association', 'club', 'research', 'retailer', 'other'];
const MOTUS_ORG_CATEGORIES = ['business', 'association', 'club', 'research', 'retailer', 'other'];
const MOTUS_BEVERAGES = ['coffee', 'tea', 'both'];
const MOTUS_PERIODS = ['asap', '1-3m', '3-6m', '6m+', 'flexible'];
const MOTUS_USES = ['personal', 'hiking', 'camping', 'travel', 'office', 'sports', 'club', 'research', 'gifting', 'events', 'retail', 'other'];
/** Keep in sync with src/content/products.ts (orderable products). */
const MOTUS_PRODUCTS = ['motus-portable' => ['en' => 'MOTUS Portable Coffee & Tea Maker', 'fr' => 'Machine à café et thé portable MOTUS']];

require_once __DIR__ . '/_countries.php';

/* ------------------------------------------------------------------ */
/* Configuration                                                        */
/* ------------------------------------------------------------------ */

function motus_config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }
    $defaults = [
        'db_host' => 'localhost',
        'db_port' => 3306,
        'db_name' => '',
        'db_user' => '',
        'db_pass' => '',
        'admin_email' => 'sadhan-jyoti.dutta@syntheatech.com',
        'from_email' => 'sadhan-jyoti.dutta@syntheatech.com',
        'from_name' => 'MOTUS by Synthea',
        'transport' => 'mail', // "mail" (PHP mail) or "smtp"
        'smtp_host' => 'smtp.hostinger.com',
        'smtp_port' => 465,
        'smtp_secure' => 'ssl',
        'smtp_user' => '',
        'smtp_pass' => '',
        'site_url' => 'https://motus.syntheatech.com',
        'setup_token' => '',
        'retention_months_requests' => 36,
        'retention_months_waitlist' => 24,
        'allowed_origins' => [],
    ];
    // 1) Outside the web root: …/domains/syntheatech.com/motus-config.php (public_html/motus/api → up 3)
    // 2) Next to this script (denied by api/.htaccess) — local testing only.
    $candidates = [dirname(__DIR__, 3) . '/motus-config.php', __DIR__ . '/motus-config.php'];
    $config = $defaults;
    foreach ($candidates as $file) {
        if (is_file($file)) {
            $loaded = include $file;
            if (is_array($loaded)) {
                $config = array_merge($defaults, $loaded);
                break;
            }
        }
    }
    $pass = (string) $config['smtp_pass'];
    if ($config['transport'] === 'smtp' && ($config['smtp_user'] === '' || $pass === '' || strpos($pass, 'PUT-') === 0)) {
        $config['transport'] = 'mail';
    }
    return $config;
}

function motus_db_configured(): bool
{
    $c = motus_config();
    return $c['db_name'] !== '' && $c['db_user'] !== '';
}

/* ------------------------------------------------------------------ */
/* Database                                                             */
/* ------------------------------------------------------------------ */

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $c = motus_config();
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['db_host'], (int) $c['db_port'], $c['db_name']);
    $pdo = new PDO($dsn, (string) $c['db_user'], (string) $c['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
    motus_migrate($pdo);
    return $pdo;
}

/** Creates/updates tables. Idempotent; tracked with a schema version. */
function motus_migrate(PDO $pdo): void
{
    $pdo->exec('CREATE TABLE IF NOT EXISTS motus_meta (k VARCHAR(64) PRIMARY KEY, v VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    $version = (int) ($pdo->query("SELECT v FROM motus_meta WHERE k = 'schema_version'")->fetchColumn() ?: 0);
    if ($version >= 1) {
        return;
    }
    $pdo->exec("CREATE TABLE IF NOT EXISTS motus_batches (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        identifier VARCHAR(40) NOT NULL UNIQUE,
        product VARCHAR(60) NOT NULL DEFAULT 'motus-portable',
        available_qty INT UNSIGNED NOT NULL DEFAULT 0,
        release_date DATE NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'planned',
        notes TEXT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec("CREATE TABLE IF NOT EXISTS motus_preorders (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(20) NOT NULL UNIQUE,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        lang CHAR(2) NOT NULL,
        category VARCHAR(20) NOT NULL,
        first_name VARCHAR(80) NOT NULL,
        last_name VARCHAR(80) NOT NULL,
        email VARCHAR(254) NOT NULL,
        phone_dial VARCHAR(8) NOT NULL,
        phone VARCHAR(30) NOT NULL,
        organization VARCHAR(160) NULL,
        role VARCHAR(120) NULL,
        website VARCHAR(200) NULL,
        product VARCHAR(60) NOT NULL,
        quantity INT UNSIGNED NOT NULL,
        beverage VARCHAR(10) NOT NULL,
        intended_use VARCHAR(20) NOT NULL,
        delivery_period VARCHAR(12) NOT NULL,
        comments TEXT NULL,
        country CHAR(2) NOT NULL,
        city VARCHAR(100) NOT NULL,
        postal_code VARCHAR(20) NOT NULL,
        delivery_notes VARCHAR(500) NULL,
        marketing_consent TINYINT(1) NOT NULL DEFAULT 0,
        terms_accepted_at DATETIME NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'new',
        batch_id INT UNSIGNED NULL,
        is_partner_lead TINYINT(1) NOT NULL DEFAULT 0,
        admin_notes TEXT NULL,
        last_contact_at DATETIME NULL,
        INDEX idx_status (status), INDEX idx_country (country), INDEX idx_category (category),
        INDEX idx_email (email), INDEX idx_created (created_at), INDEX idx_batch (batch_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec("CREATE TABLE IF NOT EXISTS motus_waitlist (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        reference VARCHAR(20) NOT NULL UNIQUE,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        lang CHAR(2) NOT NULL,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(254) NOT NULL UNIQUE,
        country CHAR(2) NOT NULL,
        category VARCHAR(20) NOT NULL,
        quantity INT UNSIGNED NOT NULL,
        intended_use VARCHAR(20) NOT NULL,
        marketing_consent TINYINT(1) NOT NULL DEFAULT 0,
        consent_at DATETIME NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'waiting',
        admin_notes TEXT NULL,
        INDEX idx_country (country), INDEX idx_category (category), INDEX idx_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec("CREATE TABLE IF NOT EXISTS motus_admins (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(254) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        created_at DATETIME NOT NULL,
        last_login_at DATETIME NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec("CREATE TABLE IF NOT EXISTS motus_rate (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        bucket VARCHAR(32) NOT NULL,
        key_hash CHAR(64) NOT NULL,
        created_at DATETIME NOT NULL,
        INDEX idx_lookup (bucket, key_hash, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $pdo->exec("INSERT INTO motus_meta (k, v) VALUES ('schema_version', '1') ON DUPLICATE KEY UPDATE v = '1'");
}

function now(): string
{
    return gmdate('Y-m-d H:i:s');
}

/* ------------------------------------------------------------------ */
/* HTTP helpers                                                         */
/* ------------------------------------------------------------------ */

function send_json(int $status, array $body, array $headers = []): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    foreach ($headers as $h) {
        header($h);
    }
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function client_ip(): string
{
    foreach (['HTTP_CF_CONNECTING_IP', 'REMOTE_ADDR'] as $k) {
        if (!empty($_SERVER[$k])) {
            return (string) $_SERVER[$k];
        }
    }
    return 'unknown';
}

/** Rejects cross-site POSTs (CSRF) — allows this host, the configured site and extra origins. */
function same_origin(): bool
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return true;
    }
    $oh = strtolower((string) parse_url($origin, PHP_URL_HOST));
    $host = strtolower((string) preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
    $c = motus_config();
    $allowed = array_merge([$host, strtolower((string) parse_url((string) $c['site_url'], PHP_URL_HOST))], array_map('strtolower', (array) $c['allowed_origins']));
    return $oh !== '' && in_array($oh, $allowed, true);
}

function read_json_body(int $max = 65536): array
{
    $raw = (string) file_get_contents('php://input', false, null, 0, $max + 1);
    if (strlen($raw) > $max) {
        send_json(413, ['ok' => false, 'message' => 'Request too large.']);
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/** DB-backed sliding-window rate limit. Returns seconds to wait (0 = allowed). */
function rate_limited(string $bucket, int $limit, int $windowSeconds): int
{
    $pdo = db();
    $key = hash('sha256', 'motus|' . $bucket . '|' . client_ip());
    $since = gmdate('Y-m-d H:i:s', time() - $windowSeconds);
    if (random_int(1, 40) === 1) {
        $pdo->prepare('DELETE FROM motus_rate WHERE created_at < ?')->execute([gmdate('Y-m-d H:i:s', time() - 86400)]);
    }
    $st = $pdo->prepare('SELECT COUNT(*), MIN(created_at) FROM motus_rate WHERE bucket = ? AND key_hash = ? AND created_at >= ?');
    $st->execute([$bucket, $key, $since]);
    [$count, $oldest] = $st->fetch(PDO::FETCH_NUM);
    if ((int) $count >= $limit) {
        return max(1, $windowSeconds - (time() - (int) strtotime($oldest . ' UTC')));
    }
    $pdo->prepare('INSERT INTO motus_rate (bucket, key_hash, created_at) VALUES (?, ?, ?)')->execute([$bucket, $key, now()]);
    return 0;
}

/* ------------------------------------------------------------------ */
/* Validation                                                           */
/* ------------------------------------------------------------------ */

function str_field(array $d, string $k, int $max = 500): string
{
    $v = $d[$k] ?? '';
    if (!is_string($v) && !is_int($v)) {
        return '';
    }
    $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $v) ?? '');
    return function_exists('mb_substr') ? mb_substr($v, 0, $max + 1, 'UTF-8') : substr($v, 0, $max + 1);
}

function slen(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

function valid_email(string $e): bool
{
    return slen($e) <= 254 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false;
}

function bot_check(array $d): bool
{
    $hp = isset($d['company_site']) && is_string($d['company_site']) ? trim($d['company_site']) : '';
    $started = (int) ($d['startedAt'] ?? 0);
    $elapsed = (int) round(microtime(true) * 1000) - $started;
    return $hp !== '' || $started <= 0 || $elapsed < 3000;
}

function new_reference(string $prefix, string $table): string
{
    $alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for ($attempt = 0; $attempt < 8; $attempt++) {
        $s = '';
        for ($i = 0; $i < 8; $i++) {
            $s .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        $ref = $prefix . '-' . substr($s, 0, 4) . '-' . substr($s, 4);
        $st = db()->prepare("SELECT 1 FROM $table WHERE reference = ?");
        $st->execute([$ref]);
        if (!$st->fetchColumn()) {
            return $ref;
        }
    }
    throw new RuntimeException('Could not allocate a reference');
}

function lang_of(array $d): string
{
    return ($d['lang'] ?? '') === 'fr' ? 'fr' : 'en';
}

function country_name(string $code, string $lang): string
{
    if (class_exists('Locale') && function_exists('locale_get_display_region')) {
        $n = locale_get_display_region('-' . $code, $lang);
        if ($n && $n !== $code) {
            return $n;
        }
    }
    return $code;
}

/* ------------------------------------------------------------------ */
/* Email                                                                */
/* ------------------------------------------------------------------ */

function hsafe(string $s): string
{
    return trim((string) preg_replace('/[\r\n]+/', ' ', $s));
}

function enc_header(string $s): string
{
    return '=?UTF-8?B?' . base64_encode(hsafe($s)) . '?=';
}

function e(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

/** @return array{0: string[], 1: string} headers and body */
function build_mime(string $replyTo, string $text, string $html): array
{
    $c = motus_config();
    $alt = 'alt_' . bin2hex(random_bytes(12));
    $domain = substr((string) strrchr((string) $c['from_email'], '@'), 1) ?: 'localhost';
    $headers = [
        'From: ' . enc_header((string) $c['from_name']) . ' <' . hsafe((string) $c['from_email']) . '>',
        'Reply-To: <' . hsafe($replyTo) . '>',
        'MIME-Version: 1.0',
        'Date: ' . date(DATE_RFC2822),
        'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . $domain . '>',
        'X-Mailer: MOTUS-Website',
        'Content-Type: multipart/alternative; boundary="' . $alt . '"',
    ];
    $body = "--$alt\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($text)) . "\r\n"
        . "--$alt\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($html)) . "\r\n--$alt--\r\n";
    return [$headers, $body];
}

function smtp_send(array $c, string $to, array $headers, string $subject, string $body): void
{
    $secure = strtolower((string) $c['smtp_secure']);
    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $c['smtp_host'] . ':' . (int) $c['smtp_port'];
    $sock = @stream_socket_client($remote, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]));
    if (!$sock) {
        throw new RuntimeException("SMTP connect failed: $errstr ($errno)");
    }
    stream_set_timeout($sock, 20);
    $read = function () use ($sock): string {
        $data = '';
        while (($line = fgets($sock, 1024)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') {
                break;
            }
        }
        return $data;
    };
    $cmd = function (?string $line, array $expect) use ($sock, $read): void {
        if ($line !== null) {
            fwrite($sock, $line . "\r\n");
        }
        $resp = $read();
        if (!in_array((int) substr($resp, 0, 3), $expect, true)) {
            throw new RuntimeException('SMTP error: ' . trim($resp));
        }
    };
    $helo = parse_url((string) $c['site_url'], PHP_URL_HOST) ?: 'localhost';
    $cmd(null, [220]);
    $cmd('EHLO ' . $helo, [250]);
    if ($secure === 'tls') {
        $cmd('STARTTLS', [220]);
        if (!stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            throw new RuntimeException('STARTTLS failed');
        }
        $cmd('EHLO ' . $helo, [250]);
    }
    if ($secure !== 'none' || $c['smtp_user'] !== '') {
        $cmd('AUTH LOGIN', [334]);
        $cmd(base64_encode((string) $c['smtp_user']), [334]);
        $cmd(base64_encode((string) $c['smtp_pass']), [235]);
    }
    $cmd('MAIL FROM:<' . hsafe((string) $c['from_email']) . '>', [250]);
    $cmd('RCPT TO:<' . hsafe($to) . '>', [250, 251]);
    $cmd('DATA', [354]);
    $msg = implode("\r\n", array_merge($headers, ['To: <' . hsafe($to) . '>', 'Subject: ' . enc_header($subject)])) . "\r\n\r\n" . $body;
    $msg = preg_replace('/^\./m', '..', str_replace(["\r\n", "\n"], ["\n", "\r\n"], $msg));
    fwrite($sock, $msg . "\r\n.\r\n");
    $cmd(null, [250]);
    fwrite($sock, "QUIT\r\n");
    fclose($sock);
}

/** Sends one email. Throws on failure. */
function send_mail(string $to, string $subject, string $text, string $html, string $replyTo): void
{
    $c = motus_config();
    [$headers, $body] = build_mime($replyTo, $text, $html);
    if ($c['transport'] === 'smtp') {
        smtp_send($c, $to, $headers, $subject, $body);
        return;
    }
    $h = implode("\r\n", $headers);
    $from = hsafe((string) $c['from_email']);
    if (!@mail($to, enc_header($subject), $body, $h, '-f' . $from) && !@mail($to, enc_header($subject), $body, $h)) {
        throw new RuntimeException('mail() returned false');
    }
}

/** Simple branded HTML wrapper for emails. */
function email_html(string $title, string $inner, string $lang): string
{
    $foot = $lang === 'fr'
        ? 'MOTUS by Synthea — une marque de Synthea Advanced Technologies'
        : 'MOTUS by Synthea — a brand by Synthea Advanced Technologies';
    return '<!doctype html><html><body style="margin:0;background:#0B0D0F;font-family:Arial,Helvetica,sans-serif;color:#F5F5F3">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">'
        . '<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#202428;border-radius:16px">'
        . '<tr><td style="padding:32px 32px 8px;letter-spacing:.42em;font-weight:300;font-size:18px">MOTUS</td></tr>'
        . '<tr><td style="padding:8px 32px 32px;font-size:15px;line-height:1.6">'
        . '<h1 style="margin:0 0 16px;font-size:24px;text-transform:uppercase;color:#F5F5F3">' . e($title) . '</h1>' . $inner
        . '</td></tr><tr><td style="padding:16px 32px;border-top:1px solid #2C3137;font-size:12px;color:#9AA3AD">' . e($foot) . '</td></tr>'
        . '</table></td></tr></table></body></html>';
}
