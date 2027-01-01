<?php
/**
 * MOTUS administration — /admin/
 *
 * Authenticated dashboard for pre-orders, waiting list, batches, CSV export
 * and GDPR data management. Single file, no external dependencies.
 *
 * First use: set 'setup_token' in motus-config.php, open /admin/ and create
 * the administrator account (the token is required once).
 */

declare(strict_types=1);
require dirname(__DIR__) . '/api/_lib.php';

/* ------------------------------------------------------------------ */
/* Security headers & session                                          */
/* ------------------------------------------------------------------ */
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('MOTUSADMIN');
session_set_cookie_params(['lifetime' => 0, 'path' => '/admin/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();

const IDLE_TIMEOUT = 3600;      // 1 hour of inactivity
const ABSOLUTE_TIMEOUT = 43200; // 12 hours

function h($s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}
function csrf(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}
function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . h(csrf()) . '">';
}
function check_csrf(): void
{
    if (!hash_equals($_SESSION['csrf'] ?? '', (string) ($_POST['csrf'] ?? ''))) {
        http_response_code(400);
        exit('Invalid form token. Please go back and reload the page.');
    }
}
function redirect(string $to): void
{
    header('Location: ' . $to, true, 303);
    exit;
}
function flash(string $m, string $type = 'ok'): void
{
    $_SESSION['flash'] = [$m, $type];
}
function logged_in(): bool
{
    if (empty($_SESSION['admin_id'])) {
        return false;
    }
    $t = time();
    if ($t - ($_SESSION['last'] ?? 0) > IDLE_TIMEOUT || $t - ($_SESSION['since'] ?? 0) > ABSOLUTE_TIMEOUT) {
        $_SESSION = [];
        session_regenerate_id(true);
        return false;
    }
    $_SESSION['last'] = $t;
    return true;
}
function q(string $k, string $default = ''): string
{
    $v = $_GET[$k] ?? $default;
    return is_string($v) ? trim($v) : $default;
}

$config = motus_config();
$page = q('p', 'dashboard');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if (!motus_db_configured()) {
    layout('Setup required', '<div class="card"><h2>Database not configured</h2><p>Create a MySQL database in hPanel and add its credentials to <code>motus-config.php</code> (outside the web root). See docs/MOTUS.md.</p></div>', false);
    exit;
}
try {
    $pdo = db();
} catch (Throwable $ex) {
    error_log('[motus-admin] DB connection failed: ' . $ex->getMessage());
    layout('Database error', '<div class="card"><h2>Cannot connect to the database</h2><p>Check the database settings in <code>motus-config.php</code>.</p></div>', false);
    exit;
}

$adminCount = (int) $pdo->query('SELECT COUNT(*) FROM motus_admins')->fetchColumn();

/* ------------------------------------------------------------------ */
/* First-run setup                                                      */
/* ------------------------------------------------------------------ */
if ($adminCount === 0) {
    $error = '';
    if ($method === 'POST') {
        check_csrf();
        $token = (string) ($_POST['token'] ?? '');
        $email = trim((string) ($_POST['email'] ?? ''));
        $pw = (string) ($_POST['password'] ?? '');
        $pw2 = (string) ($_POST['password2'] ?? '');
        if (rate_limited('admin-setup', 10, 900) > 0) {
            $error = 'Too many attempts. Try again later.';
        } elseif ((string) $config['setup_token'] === '' || strlen((string) $config['setup_token']) < 16 || !hash_equals((string) $config['setup_token'], $token)) {
            $error = 'Invalid setup token.';
        } elseif (!valid_email($email)) {
            $error = 'Please enter a valid email address.';
        } elseif (strlen($pw) < 12) {
            $error = 'The password must be at least 12 characters.';
        } elseif ($pw !== $pw2) {
            $error = 'The passwords do not match.';
        } else {
            $pdo->prepare('INSERT INTO motus_admins (email, password_hash, created_at) VALUES (?, ?, ?)')->execute([$email, password_hash($pw, PASSWORD_DEFAULT), now()]);
            flash('Administrator account created. Please sign in.');
            redirect('./');
        }
    }
    $noToken = strlen((string) $config['setup_token']) < 16;
    $body = '<div class="card narrow"><h2>Create the administrator account</h2>'
        . ($noToken ? '<p class="warn">Add a <code>setup_token</code> of at least 16 random characters to <code>motus-config.php</code> first.</p>' : '')
        . ($error ? '<p class="err">' . h($error) . '</p>' : '')
        . '<form method="post">' . csrf_field()
        . '<label>Setup token<input name="token" type="password" required autocomplete="off"></label>'
        . '<label>Email<input name="email" type="email" required autocomplete="username"></label>'
        . '<label>Password (min. 12 characters)<input name="password" type="password" minlength="12" required autocomplete="new-password"></label>'
        . '<label>Repeat password<input name="password2" type="password" minlength="12" required autocomplete="new-password"></label>'
        . '<button class="btn">Create account</button></form></div>';
    layout('Setup', $body, false);
    exit;
}

/* ------------------------------------------------------------------ */
/* Login / logout                                                       */
/* ------------------------------------------------------------------ */
if ($page === 'logout' && $method === 'POST') {
    check_csrf();
    $_SESSION = [];
    session_regenerate_id(true);
    redirect('./');
}

if (!logged_in()) {
    $error = '';
    if ($method === 'POST') {
        check_csrf();
        if (rate_limited('admin-login', 8, 900) > 0) {
            $error = 'Too many sign-in attempts. Please wait 15 minutes.';
        } else {
            $st = $pdo->prepare('SELECT id, password_hash FROM motus_admins WHERE email = ?');
            $st->execute([trim((string) ($_POST['email'] ?? ''))]);
            $row = $st->fetch();
            $pw = (string) ($_POST['password'] ?? '');
            // Constant-ish time: always verify against a hash.
            $hash = $row['password_hash'] ?? '$2y$10$usesomesillystringforsaltisabadidea0000000000000000000000';
            if ($row && password_verify($pw, $hash)) {
                session_regenerate_id(true);
                $_SESSION['admin_id'] = (int) $row['id'];
                $_SESSION['since'] = $_SESSION['last'] = time();
                if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
                    $pdo->prepare('UPDATE motus_admins SET password_hash=? WHERE id=?')->execute([password_hash($pw, PASSWORD_DEFAULT), $row['id']]);
                }
                $pdo->prepare('UPDATE motus_admins SET last_login_at=? WHERE id=?')->execute([now(), $row['id']]);
                redirect('./');
            }
            password_verify($pw, $hash);
            $error = 'Incorrect email or password.';
        }
    }
    $body = '<div class="card narrow"><h2>Sign in</h2>' . ($error ? '<p class="err">' . h($error) . '</p>' : '')
        . '<form method="post">' . csrf_field()
        . '<label>Email<input name="email" type="email" required autocomplete="username" autofocus></label>'
        . '<label>Password<input name="password" type="password" required autocomplete="current-password"></label>'
        . '<button class="btn">Sign in</button></form></div>';
    layout('Sign in', $body, false);
    exit;
}

/* ------------------------------------------------------------------ */
/* Helpers for lists                                                    */
/* ------------------------------------------------------------------ */
$statusLabels = [
    'new' => 'New request', 'waiting_list' => 'Waiting list', 'contacted' => 'Contacted',
    'awaiting_confirmation' => 'Awaiting confirmation', 'confirmed' => 'Confirmed',
    'preparing_shipment' => 'Preparing shipment', 'shipped' => 'Shipped', 'cancelled' => 'Cancelled',
];
$pendingStatuses = ['new', 'waiting_list', 'contacted', 'awaiting_confirmation'];
$confirmedStatuses = ['confirmed', 'preparing_shipment', 'shipped'];

function preorder_filters(): array
{
    $where = ['1=1'];
    $args = [];
    if (($s = q('q')) !== '') {
        $where[] = '(reference LIKE ? OR email LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR organization LIKE ? OR city LIKE ?)';
        $like = '%' . $s . '%';
        array_push($args, $like, $like, $like, $like, $like, $like);
    }
    foreach (['status' => 'status', 'category' => 'category', 'country' => 'country'] as $param => $col) {
        if (($v = q($param)) !== '') {
            $where[] = "$col = ?";
            $args[] = $v;
        }
    }
    if (($b = q('batch')) !== '') {
        if ($b === 'none') {
            $where[] = 'batch_id IS NULL';
        } else {
            $where[] = 'batch_id = ?';
            $args[] = (int) $b;
        }
    }
    if (q('partner') === '1') {
        $where[] = 'is_partner_lead = 1';
    }
    if (q('marketing') === '1') {
        $where[] = 'marketing_consent = 1';
    }
    return [implode(' AND ', $where), $args];
}

function waitlist_filters(): array
{
    $where = ['1=1'];
    $args = [];
    if (($s = q('q')) !== '') {
        $where[] = '(reference LIKE ? OR email LIKE ? OR name LIKE ?)';
        $like = '%' . $s . '%';
        array_push($args, $like, $like, $like);
    }
    foreach (['status', 'category', 'country'] as $col) {
        if (($v = q($col)) !== '') {
            $where[] = "$col = ?";
            $args[] = $v;
        }
    }
    return [implode(' AND ', $where), $args];
}

function select_opts(array $values, string $current, array $labels = []): string
{
    $o = '';
    foreach ($values as $v) {
        $o .= '<option value="' . h($v) . '"' . ($v === $current ? ' selected' : '') . '>' . h($labels[$v] ?? $v) . '</option>';
    }
    return $o;
}

function qs(array $overrides): string
{
    $params = array_merge($_GET, $overrides);
    return '?' . http_build_query(array_filter($params, fn ($v) => $v !== '' && $v !== null));
}

function csv_safe($v): string
{
    $v = (string) $v;
    return preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v;
}

/* ------------------------------------------------------------------ */
/* POST actions                                                         */
/* ------------------------------------------------------------------ */
if ($method === 'POST') {
    check_csrf();
    $action = (string) ($_POST['action'] ?? '');
    $id = (int) ($_POST['id'] ?? 0);

    if ($action === 'preorder_update') {
        $status = (string) ($_POST['status'] ?? '');
        $batch = ($_POST['batch_id'] ?? '') === '' ? null : (int) $_POST['batch_id'];
        if (in_array($status, MOTUS_STATUSES, true)) {
            $contact = in_array($status, ['contacted', 'awaiting_confirmation', 'confirmed'], true) ? now() : null;
            $pdo->prepare('UPDATE motus_preorders SET status=?, batch_id=?, admin_notes=?, is_partner_lead=?, updated_at=?, last_contact_at=COALESCE(?, last_contact_at) WHERE id=?')
                ->execute([$status, $batch, substr((string) ($_POST['admin_notes'] ?? ''), 0, 5000), isset($_POST['partner']) ? 1 : 0, now(), $contact, $id]);
            flash('Request updated.');
        }
        redirect('?p=preorder&id=' . $id);
    }
    if ($action === 'preorder_delete' && ($_POST['confirm'] ?? '') === 'DELETE') {
        $pdo->prepare('DELETE FROM motus_preorders WHERE id=?')->execute([$id]);
        flash('Request deleted permanently.');
        redirect('?p=preorders');
    }
    if ($action === 'waitlist_update') {
        $status = (string) ($_POST['status'] ?? '');
        if (in_array($status, MOTUS_WAITLIST_STATUSES, true)) {
            $pdo->prepare('UPDATE motus_waitlist SET status=?, admin_notes=?, updated_at=? WHERE id=?')->execute([$status, substr((string) ($_POST['admin_notes'] ?? ''), 0, 5000), now(), $id]);
            flash('Registration updated.');
        }
        redirect('?p=waitlist_entry&id=' . $id);
    }
    if ($action === 'waitlist_delete' && ($_POST['confirm'] ?? '') === 'DELETE') {
        $pdo->prepare('DELETE FROM motus_waitlist WHERE id=?')->execute([$id]);
        flash('Registration deleted permanently.');
        redirect('?p=waitlist');
    }
    if ($action === 'batch_save') {
        $ident = trim((string) ($_POST['identifier'] ?? ''));
        $qty = max(0, (int) ($_POST['available_qty'] ?? 0));
        $date = (string) ($_POST['release_date'] ?? '');
        $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ? $date : null;
        $status = in_array($_POST['status'] ?? '', MOTUS_BATCH_STATUSES, true) ? $_POST['status'] : 'planned';
        $product = array_key_exists($_POST['product'] ?? '', MOTUS_PRODUCTS) ? $_POST['product'] : 'motus-portable';
        $notes = substr((string) ($_POST['notes'] ?? ''), 0, 2000);
        if ($ident === '' || strlen($ident) > 40) {
            flash('Batch identifier is required (max 40 characters).', 'err');
        } else {
            try {
                if ($id > 0) {
                    $pdo->prepare('UPDATE motus_batches SET identifier=?, product=?, available_qty=?, release_date=?, status=?, notes=?, updated_at=? WHERE id=?')->execute([$ident, $product, $qty, $date, $status, $notes, now(), $id]);
                } else {
                    $pdo->prepare('INSERT INTO motus_batches (identifier, product, available_qty, release_date, status, notes, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)')->execute([$ident, $product, $qty, $date, $status, $notes, now(), now()]);
                }
                flash('Batch saved.');
            } catch (PDOException $ex) {
                flash('A batch with this identifier already exists.', 'err');
            }
        }
        redirect('?p=batches');
    }
    if ($action === 'batch_delete') {
        $pdo->prepare('UPDATE motus_preorders SET batch_id=NULL WHERE batch_id=?')->execute([$id]);
        $pdo->prepare('DELETE FROM motus_batches WHERE id=?')->execute([$id]);
        flash('Batch deleted; its requests are now unassigned.');
        redirect('?p=batches');
    }
    if ($action === 'erase_email') {
        $email = trim((string) ($_POST['email'] ?? ''));
        if (valid_email($email) && ($_POST['confirm'] ?? '') === 'DELETE') {
            $a = $pdo->prepare('DELETE FROM motus_preorders WHERE email=?');
            $a->execute([$email]);
            $b = $pdo->prepare('DELETE FROM motus_waitlist WHERE email=?');
            $b->execute([$email]);
            flash(sprintf('Deleted %d pre-order request(s) and %d waiting-list registration(s) for this email.', $a->rowCount(), $b->rowCount()));
        } else {
            flash('Enter a valid email and type DELETE to confirm.', 'err');
        }
        redirect('?p=privacy');
    }
    if ($action === 'retention_run') {
        [$pre, $wl] = retention_queries((int) $config['retention_months_requests'], (int) $config['retention_months_waitlist']);
        $a = $pdo->prepare('DELETE FROM motus_preorders WHERE ' . $pre[0]);
        $a->execute($pre[1]);
        $b = $pdo->prepare('DELETE FROM motus_waitlist WHERE ' . $wl[0]);
        $b->execute($wl[1]);
        flash(sprintf('Retention cleanup: %d request(s) and %d waiting-list registration(s) deleted.', $a->rowCount(), $b->rowCount()));
        redirect('?p=privacy');
    }
    if ($action === 'password') {
        $st = $pdo->prepare('SELECT password_hash FROM motus_admins WHERE id=?');
        $st->execute([$_SESSION['admin_id']]);
        $hash = (string) $st->fetchColumn();
        $new = (string) ($_POST['new'] ?? '');
        if (!password_verify((string) ($_POST['current'] ?? ''), $hash)) {
            flash('Current password is incorrect.', 'err');
        } elseif (strlen($new) < 12 || $new !== (string) ($_POST['new2'] ?? '')) {
            flash('The new password must be at least 12 characters and match the confirmation.', 'err');
        } else {
            $pdo->prepare('UPDATE motus_admins SET password_hash=? WHERE id=?')->execute([password_hash($new, PASSWORD_DEFAULT), $_SESSION['admin_id']]);
            session_regenerate_id(true);
            flash('Password changed.');
        }
        redirect('?p=account');
    }
    redirect('./');
}

/** Rows past their retention period. */
function retention_queries(int $reqMonths, int $wlMonths): array
{
    $reqCut = gmdate('Y-m-d H:i:s', strtotime("-$reqMonths months"));
    $wlCut = gmdate('Y-m-d H:i:s', strtotime("-$wlMonths months"));
    $unsubCut = gmdate('Y-m-d H:i:s', strtotime('-1 month'));
    return [
        ["status IN ('new','waiting_list','contacted','awaiting_confirmation','cancelled') AND COALESCE(last_contact_at, updated_at) < ?", [$reqCut]],
        ["(updated_at < ?) OR (status = 'unsubscribed' AND updated_at < ?)", [$wlCut, $unsubCut]],
    ];
}

/* ------------------------------------------------------------------ */
/* CSV export                                                           */
/* ------------------------------------------------------------------ */
if ($page === 'export') {
    $type = q('type') === 'waitlist' ? 'waitlist' : 'preorders';
    if ($type === 'waitlist') {
        [$w, $a] = waitlist_filters();
        $st = $pdo->prepare("SELECT reference, created_at, updated_at, lang, name, email, country, category, quantity, intended_use, marketing_consent, status, admin_notes FROM motus_waitlist WHERE $w ORDER BY created_at DESC");
    } else {
        [$w, $a] = preorder_filters();
        $st = $pdo->prepare("SELECT p.reference, p.created_at, p.updated_at, p.lang, p.category, p.first_name, p.last_name, p.email, CONCAT(p.phone_dial,' ',p.phone) AS phone, p.organization, p.role, p.website, p.product, p.quantity, p.beverage, p.intended_use, p.delivery_period, p.country, p.city, p.postal_code, p.delivery_notes, p.comments, p.marketing_consent, p.is_partner_lead, p.status, b.identifier AS batch, p.last_contact_at, p.admin_notes FROM motus_preorders p LEFT JOIN motus_batches b ON b.id = p.batch_id WHERE " . str_replace(['reference', 'email LIKE', 'first_name', 'last_name', 'organization', 'city LIKE', 'status =', 'category =', 'country =', 'batch_id', 'is_partner_lead', 'marketing_consent'], ['p.reference', 'p.email LIKE', 'p.first_name', 'p.last_name', 'p.organization', 'p.city LIKE', 'p.status =', 'p.category =', 'p.country =', 'p.batch_id', 'p.is_partner_lead', 'p.marketing_consent'], $w) . ' ORDER BY p.created_at DESC');
    }
    $st->execute($a);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="motus-' . $type . '-' . gmdate('Ymd-His') . '.csv"');
    header('Cache-Control: no-store');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    $first = true;
    while ($row = $st->fetch()) {
        if ($first) {
            fputcsv($out, array_keys($row));
            $first = false;
        }
        fputcsv($out, array_map('csv_safe', array_values($row)));
    }
    if ($first) {
        fputcsv($out, ['no rows']);
    }
    fclose($out);
    exit;
}

/* ------------------------------------------------------------------ */
/* Pages                                                                */
/* ------------------------------------------------------------------ */
$batches = $pdo->query('SELECT * FROM motus_batches ORDER BY COALESCE(release_date, "9999-12-31"), identifier')->fetchAll();
$batchNames = array_column($batches, 'identifier', 'id');

switch ($page) {
    case 'preorders':
        [$w, $a] = preorder_filters();
        $per = 50;
        $pg = max(1, (int) q('page', '1'));
        $count = $pdo->prepare("SELECT COUNT(*), COALESCE(SUM(quantity),0) FROM motus_preorders WHERE $w");
        $count->execute($a);
        [$total, $units] = $count->fetch(PDO::FETCH_NUM);
        $st = $pdo->prepare("SELECT * FROM motus_preorders WHERE $w ORDER BY created_at DESC LIMIT $per OFFSET " . (($pg - 1) * $per));
        $st->execute($a);
        $rows = $st->fetchAll();
        $countries = $pdo->query('SELECT DISTINCT country FROM motus_preorders ORDER BY country')->fetchAll(PDO::FETCH_COLUMN);
        $html = '<form class="filters" method="get"><input type="hidden" name="p" value="preorders">'
            . '<input name="q" placeholder="Search name, email, reference, organisation, city" value="' . h(q('q')) . '">'
            . '<select name="status"><option value="">All statuses</option>' . select_opts(MOTUS_STATUSES, q('status'), $statusLabels) . '</select>'
            . '<select name="category"><option value="">All categories</option>' . select_opts(MOTUS_CATEGORIES, q('category')) . '</select>'
            . '<select name="country"><option value="">All countries</option>' . select_opts($countries, q('country')) . '</select>'
            . '<select name="batch"><option value="">All batches</option><option value="none"' . (q('batch') === 'none' ? ' selected' : '') . '>Unassigned</option>' . select_opts(array_map('strval', array_keys($batchNames)), q('batch'), array_map('strval', $batchNames)) . '</select>'
            . '<label class="inline"><input type="checkbox" name="partner" value="1"' . (q('partner') === '1' ? ' checked' : '') . '> Partner leads</label>'
            . '<label class="inline"><input type="checkbox" name="marketing" value="1"' . (q('marketing') === '1' ? ' checked' : '') . '> Marketing consent</label>'
            . '<button class="btn">Filter</button> <a class="btn ghost" href="?p=preorders">Reset</a> <a class="btn ghost" href="' . h(qs(['p' => 'export', 'type' => 'preorders'])) . '">Export CSV</a></form>'
            . '<p class="muted">' . (int) $total . ' request(s) · ' . (int) $units . ' unit(s)</p>'
            . '<div class="table"><table><thead><tr><th>Reference</th><th>Date</th><th>Name / organisation</th><th>Category</th><th>Country</th><th class="num">Qty</th><th>Status</th><th>Batch</th><th></th></tr></thead><tbody>';
        foreach ($rows as $r) {
            $html .= '<tr><td><a href="?p=preorder&id=' . (int) $r['id'] . '">' . h($r['reference']) . '</a></td><td>' . h(substr($r['created_at'], 0, 10)) . '</td><td>' . h($r['first_name'] . ' ' . $r['last_name']) . ($r['organization'] ? '<br><span class="muted">' . h($r['organization']) . '</span>' : '') . '</td><td>' . h($r['category']) . '</td><td>' . h($r['country']) . '</td><td class="num">' . (int) $r['quantity'] . '</td><td><span class="pill s-' . h($r['status']) . '">' . h($statusLabels[$r['status']] ?? $r['status']) . '</span></td><td>' . h($batchNames[$r['batch_id']] ?? '—') . '</td><td>' . ($r['is_partner_lead'] ? '<span class="pill partner">Partner</span>' : '') . '</td></tr>';
        }
        $html .= $rows ? '' : '<tr><td colspan="9" class="muted">No requests match these filters.</td></tr>';
        $html .= '</tbody></table></div>';
        if ($total > $per) {
            $html .= '<p class="pager">' . ($pg > 1 ? '<a href="' . h(qs(['page' => $pg - 1])) . '">← Previous</a>' : '') . ' Page ' . $pg . ' of ' . ceil($total / $per) . ' ' . ($pg * $per < $total ? '<a href="' . h(qs(['page' => $pg + 1])) . '">Next →</a>' : '') . '</p>';
        }
        layout('Pre-orders', $html);
        break;

    case 'preorder':
        $st = $pdo->prepare('SELECT * FROM motus_preorders WHERE id=?');
        $st->execute([(int) q('id')]);
        $r = $st->fetch();
        if (!$r) {
            layout('Not found', '<div class="card">Request not found.</div>');
            break;
        }
        $fields = ['reference', 'created_at', 'updated_at', 'lang', 'category', 'first_name', 'last_name', 'email', 'phone_dial', 'phone', 'organization', 'role', 'website', 'product', 'quantity', 'beverage', 'intended_use', 'delivery_period', 'comments', 'country', 'city', 'postal_code', 'delivery_notes', 'marketing_consent', 'terms_accepted_at', 'last_contact_at'];
        $html = '<p><a href="?p=preorders">← All pre-orders</a></p><div class="grid2"><div class="card"><h2>' . h($r['reference']) . '</h2><dl>';
        foreach ($fields as $k) {
            $v = $r[$k];
            if ($k === 'marketing_consent') {
                $v = $v ? 'Yes' : 'No';
            }
            if ($k === 'email') {
                $v = '<a href="mailto:' . h($r['email']) . '">' . h($r['email']) . '</a>';
                $html .= '<dt>email</dt><dd>' . $v . '</dd>';
                continue;
            }
            $html .= '<dt>' . h(str_replace('_', ' ', $k)) . '</dt><dd>' . nl2br(h($v ?? '—')) . '</dd>';
        }
        $html .= '</dl></div><div><div class="card"><h2>Manage</h2><form method="post">' . csrf_field()
            . '<input type="hidden" name="action" value="preorder_update"><input type="hidden" name="id" value="' . (int) $r['id'] . '">'
            . '<label>Status<select name="status">' . select_opts(MOTUS_STATUSES, $r['status'], $statusLabels) . '</select></label>'
            . '<label>Batch<select name="batch_id"><option value="">— Unassigned —</option>' . select_opts(array_map('strval', array_keys($batchNames)), (string) $r['batch_id'], array_map('strval', $batchNames)) . '</select></label>'
            . '<label class="inline"><input type="checkbox" name="partner" value="1"' . ($r['is_partner_lead'] ? ' checked' : '') . '> Potential commercial partner</label>'
            . '<label>Internal notes<textarea name="admin_notes" rows="6">' . h($r['admin_notes'] ?? '') . '</textarea></label>'
            . '<button class="btn">Save</button></form></div>'
            . '<div class="card danger"><h2>Delete (GDPR)</h2><form method="post">' . csrf_field()
            . '<input type="hidden" name="action" value="preorder_delete"><input type="hidden" name="id" value="' . (int) $r['id'] . '">'
            . '<label>Type DELETE to permanently remove this request<input name="confirm" autocomplete="off"></label><button class="btn red">Delete permanently</button></form></div></div></div>';
        layout('Pre-order ' . $r['reference'], $html);
        break;

    case 'waitlist':
        [$w, $a] = waitlist_filters();
        $st = $pdo->prepare("SELECT * FROM motus_waitlist WHERE $w ORDER BY created_at DESC LIMIT 500");
        $st->execute($a);
        $rows = $st->fetchAll();
        $countries = $pdo->query('SELECT DISTINCT country FROM motus_waitlist ORDER BY country')->fetchAll(PDO::FETCH_COLUMN);
        $html = '<form class="filters" method="get"><input type="hidden" name="p" value="waitlist">'
            . '<input name="q" placeholder="Search name, email, reference" value="' . h(q('q')) . '">'
            . '<select name="status"><option value="">All statuses</option>' . select_opts(MOTUS_WAITLIST_STATUSES, q('status')) . '</select>'
            . '<select name="category"><option value="">All categories</option>' . select_opts(MOTUS_CATEGORIES, q('category')) . '</select>'
            . '<select name="country"><option value="">All countries</option>' . select_opts($countries, q('country')) . '</select>'
            . '<button class="btn">Filter</button> <a class="btn ghost" href="?p=waitlist">Reset</a> <a class="btn ghost" href="' . h(qs(['p' => 'export', 'type' => 'waitlist'])) . '">Export CSV</a></form>'
            . '<p class="muted">' . count($rows) . ' registration(s) shown · ' . array_sum(array_column($rows, 'quantity')) . ' estimated unit(s)</p>'
            . '<div class="table"><table><thead><tr><th>Reference</th><th>Date</th><th>Name</th><th>Email</th><th>Category</th><th>Country</th><th class="num">Qty</th><th>Use</th><th>Status</th></tr></thead><tbody>';
        foreach ($rows as $r) {
            $html .= '<tr><td><a href="?p=waitlist_entry&id=' . (int) $r['id'] . '">' . h($r['reference']) . '</a></td><td>' . h(substr($r['created_at'], 0, 10)) . '</td><td>' . h($r['name']) . '</td><td>' . h($r['email']) . '</td><td>' . h($r['category']) . '</td><td>' . h($r['country']) . '</td><td class="num">' . (int) $r['quantity'] . '</td><td>' . h($r['intended_use']) . '</td><td><span class="pill">' . h($r['status']) . '</span></td></tr>';
        }
        $html .= $rows ? '' : '<tr><td colspan="9" class="muted">No registrations.</td></tr>';
        layout('Waiting list', $html . '</tbody></table></div>');
        break;

    case 'waitlist_entry':
        $st = $pdo->prepare('SELECT * FROM motus_waitlist WHERE id=?');
        $st->execute([(int) q('id')]);
        $r = $st->fetch();
        if (!$r) {
            layout('Not found', '<div class="card">Registration not found.</div>');
            break;
        }
        $html = '<p><a href="?p=waitlist">← Waiting list</a></p><div class="grid2"><div class="card"><h2>' . h($r['reference']) . '</h2><dl>';
        foreach (['created_at', 'updated_at', 'lang', 'name', 'email', 'country', 'category', 'quantity', 'intended_use', 'marketing_consent', 'consent_at'] as $k) {
            $html .= '<dt>' . h(str_replace('_', ' ', $k)) . '</dt><dd>' . h($k === 'marketing_consent' ? ($r[$k] ? 'Yes' : 'No') : $r[$k]) . '</dd>';
        }
        $html .= '</dl></div><div><div class="card"><h2>Manage</h2><form method="post">' . csrf_field()
            . '<input type="hidden" name="action" value="waitlist_update"><input type="hidden" name="id" value="' . (int) $r['id'] . '">'
            . '<label>Status<select name="status">' . select_opts(MOTUS_WAITLIST_STATUSES, $r['status']) . '</select></label>'
            . '<label>Internal notes<textarea name="admin_notes" rows="5">' . h($r['admin_notes'] ?? '') . '</textarea></label><button class="btn">Save</button></form></div>'
            . '<div class="card danger"><h2>Delete (GDPR)</h2><form method="post">' . csrf_field()
            . '<input type="hidden" name="action" value="waitlist_delete"><input type="hidden" name="id" value="' . (int) $r['id'] . '">'
            . '<label>Type DELETE to permanently remove this registration<input name="confirm" autocomplete="off"></label><button class="btn red">Delete permanently</button></form></div></div></div>';
        layout('Waiting list ' . $r['reference'], $html);
        break;

    case 'batches':
        $edit = null;
        if (($eid = (int) q('edit')) > 0) {
            foreach ($batches as $b) {
                if ((int) $b['id'] === $eid) {
                    $edit = $b;
                }
            }
        }
        $alloc = [];
        foreach ($pdo->query('SELECT batch_id, status, SUM(quantity) q, COUNT(*) n FROM motus_preorders WHERE batch_id IS NOT NULL GROUP BY batch_id, status') as $r) {
            $alloc[$r['batch_id']][$r['status']] = ['q' => (int) $r['q'], 'n' => (int) $r['n']];
        }
        $html = '<div class="table"><table><thead><tr><th>Batch</th><th>Product</th><th>Release date</th><th>Status</th><th class="num">Available</th><th class="num">Pending (units)</th><th class="num">Confirmed (units)</th><th class="num">Remaining</th><th></th></tr></thead><tbody>';
        foreach ($batches as $b) {
            $a = $alloc[$b['id']] ?? [];
            $pend = array_sum(array_map(fn ($s) => $a[$s]['q'] ?? 0, $pendingStatuses));
            $conf = array_sum(array_map(fn ($s) => $a[$s]['q'] ?? 0, $confirmedStatuses));
            $html .= '<tr><td><strong>' . h($b['identifier']) . '</strong>' . ($b['notes'] ? '<br><span class="muted">' . h($b['notes']) . '</span>' : '') . '</td><td>' . h($b['product']) . '</td><td>' . h($b['release_date'] ?? 'Not confirmed') . '</td><td><span class="pill">' . h($b['status']) . '</span></td><td class="num">' . (int) $b['available_qty'] . '</td><td class="num"><a href="?p=preorders&batch=' . (int) $b['id'] . '">' . $pend . '</a></td><td class="num">' . $conf . '</td><td class="num">' . ((int) $b['available_qty'] - $conf) . '</td><td><a href="?p=batches&edit=' . (int) $b['id'] . '">Edit</a></td></tr>';
        }
        $html .= $batches ? '' : '<tr><td colspan="9" class="muted">No batches yet. Create the first one below.</td></tr>';
        $html .= '</tbody></table></div>';
        $unassigned = $pdo->query("SELECT COUNT(*), COALESCE(SUM(quantity),0) FROM motus_preorders WHERE batch_id IS NULL AND status NOT IN ('cancelled')")->fetch(PDO::FETCH_NUM);
        $html .= '<p class="muted">Unassigned open demand: ' . (int) $unassigned[0] . ' request(s), ' . (int) $unassigned[1] . ' unit(s). <a href="?p=preorders&batch=none">View</a></p>';
        $v = $edit ?: ['id' => 0, 'identifier' => '', 'product' => 'motus-portable', 'available_qty' => 0, 'release_date' => '', 'status' => 'planned', 'notes' => ''];
        $html .= '<div class="grid2"><div class="card"><h2>' . ($edit ? 'Edit batch ' . h($edit['identifier']) : 'New batch') . '</h2><form method="post">' . csrf_field()
            . '<input type="hidden" name="action" value="batch_save"><input type="hidden" name="id" value="' . (int) $v['id'] . '">'
            . '<label>Identifier<input name="identifier" maxlength="40" required value="' . h($v['identifier']) . '" placeholder="e.g. BATCH-01"></label>'
            . '<label>Product<select name="product">' . select_opts(array_keys(MOTUS_PRODUCTS), (string) $v['product'], array_map(fn ($p) => $p['en'], MOTUS_PRODUCTS)) . '</select></label>'
            . '<label>Available quantity<input name="available_qty" type="number" min="0" value="' . (int) $v['available_qty'] . '"></label>'
            . '<label>Release date (leave empty until confirmed)<input name="release_date" type="date" value="' . h($v['release_date'] ?? '') . '"></label>'
            . '<label>Status<select name="status">' . select_opts(MOTUS_BATCH_STATUSES, (string) $v['status']) . '</select></label>'
            . '<label>Notes<textarea name="notes" rows="3">' . h($v['notes'] ?? '') . '</textarea></label>'
            . '<button class="btn">Save batch</button>' . ($edit ? ' <a class="btn ghost" href="?p=batches">Cancel</a>' : '') . '</form>';
        if ($edit) {
            $html .= '<form method="post" class="mt">' . csrf_field() . '<input type="hidden" name="action" value="batch_delete"><input type="hidden" name="id" value="' . (int) $edit['id'] . '"><button class="btn red">Delete batch</button></form>';
        }
        $html .= '</div><div class="card"><h2>How batches work</h2><p class="muted">Batches are internal only — nothing here is shown on the public website. Assign requests to a batch from each request page. “Pending” counts new, waiting-list, contacted and awaiting-confirmation requests; “Confirmed” counts confirmed, preparing-shipment and shipped requests.</p></div></div>';
        layout('Batches', $html);
        break;

    case 'privacy':
        [$pre, $wl] = retention_queries((int) $config['retention_months_requests'], (int) $config['retention_months_waitlist']);
        $a = $pdo->prepare('SELECT COUNT(*) FROM motus_preorders WHERE ' . $pre[0]);
        $a->execute($pre[1]);
        $b = $pdo->prepare('SELECT COUNT(*) FROM motus_waitlist WHERE ' . $wl[0]);
        $b->execute($wl[1]);
        $html = '<div class="grid2"><div class="card"><h2>Retention cleanup</h2><p class="muted">Deletes open or cancelled requests with no activity for ' . (int) $config['retention_months_requests'] . ' months, waiting-list entries older than ' . (int) $config['retention_months_waitlist'] . ' months, and unsubscribed entries after 1 month. Confirmed and shipped orders are kept.</p>'
            . '<p>Due for deletion now: <strong>' . (int) $a->fetchColumn() . '</strong> request(s), <strong>' . (int) $b->fetchColumn() . '</strong> waiting-list registration(s).</p>'
            . '<form method="post">' . csrf_field() . '<input type="hidden" name="action" value="retention_run"><button class="btn">Run cleanup now</button></form></div>'
            . '<div class="card danger"><h2>Erase a person’s data</h2><p class="muted">For GDPR erasure requests: deletes every pre-order request and waiting-list registration with this email.</p><form method="post">' . csrf_field()
            . '<input type="hidden" name="action" value="erase_email"><label>Email<input name="email" type="email" required></label><label>Type DELETE to confirm<input name="confirm" autocomplete="off"></label><button class="btn red">Erase all data</button></form></div></div>';
        layout('Data & privacy', $html);
        break;

    case 'account':
        $html = '<div class="card narrow"><h2>Change password</h2><form method="post">' . csrf_field() . '<input type="hidden" name="action" value="password">'
            . '<label>Current password<input name="current" type="password" required autocomplete="current-password"></label>'
            . '<label>New password (min. 12)<input name="new" type="password" minlength="12" required autocomplete="new-password"></label>'
            . '<label>Repeat new password<input name="new2" type="password" minlength="12" required autocomplete="new-password"></label><button class="btn">Change password</button></form></div>';
        layout('Account', $html);
        break;

    default:
        $t = $pdo->query("SELECT COUNT(*) n, COALESCE(SUM(quantity),0) q, COALESCE(SUM(is_partner_lead),0) partners FROM motus_preorders WHERE status <> 'cancelled'")->fetch();
        $w = $pdo->query("SELECT COUNT(*) n, COALESCE(SUM(quantity),0) q FROM motus_waitlist WHERE status <> 'unsubscribed'")->fetch();
        $new = (int) $pdo->query("SELECT COUNT(*) FROM motus_preorders WHERE status = 'new'")->fetchColumn();
        $byStatus = $pdo->query('SELECT status, COUNT(*) n, SUM(quantity) q FROM motus_preorders GROUP BY status')->fetchAll(PDO::FETCH_UNIQUE);
        $byCat = $pdo->query("SELECT category, COUNT(*) n, SUM(quantity) q FROM motus_preorders WHERE status <> 'cancelled' GROUP BY category ORDER BY q DESC")->fetchAll();
        $byCountry = $pdo->query("SELECT country, SUM(n) n, SUM(q) q FROM (SELECT country, COUNT(*) n, SUM(quantity) q FROM motus_preorders WHERE status <> 'cancelled' GROUP BY country UNION ALL SELECT country, COUNT(*) n, SUM(quantity) q FROM motus_waitlist WHERE status <> 'unsubscribed' GROUP BY country) x GROUP BY country ORDER BY q DESC LIMIT 15")->fetchAll();
        $recent = $pdo->query('SELECT id, reference, created_at, first_name, last_name, organization, quantity, status, is_partner_lead FROM motus_preorders ORDER BY created_at DESC LIMIT 8')->fetchAll();

        $html = '<div class="kpis">'
            . '<div class="kpi"><span>Open pre-order requests</span><strong>' . (int) $t['n'] . '</strong></div>'
            . '<div class="kpi"><span>Units requested</span><strong>' . (int) $t['q'] . '</strong></div>'
            . '<div class="kpi"><span>Waiting list (people · units)</span><strong>' . (int) $w['n'] . ' · ' . (int) $w['q'] . '</strong></div>'
            . '<div class="kpi"><span>Total demand (units)</span><strong>' . ((int) $t['q'] + (int) $w['q']) . '</strong></div>'
            . '<div class="kpi"><span>Potential partners</span><strong><a href="?p=preorders&partner=1">' . (int) $t['partners'] . '</a></strong></div>'
            . '<div class="kpi accent"><span>New, not yet handled</span><strong><a href="?p=preorders&status=new">' . $new . '</a></strong></div></div>';
        $html .= '<div class="grid3"><div class="card"><h2>By status</h2><table>';
        foreach (MOTUS_STATUSES as $s) {
            $html .= '<tr><td><a href="?p=preorders&status=' . h($s) . '">' . h($statusLabels[$s]) . '</a></td><td class="num">' . (int) ($byStatus[$s]['n'] ?? 0) . '</td><td class="num muted">' . (int) ($byStatus[$s]['q'] ?? 0) . ' u</td></tr>';
        }
        $html .= '</table></div><div class="card"><h2>By category</h2><table>';
        foreach ($byCat as $r) {
            $html .= '<tr><td><a href="?p=preorders&category=' . h($r['category']) . '">' . h($r['category']) . '</a></td><td class="num">' . (int) $r['n'] . '</td><td class="num muted">' . (int) $r['q'] . ' u</td></tr>';
        }
        $html .= ($byCat ? '' : '<tr><td class="muted">No data yet</td></tr>') . '</table></div><div class="card"><h2>Top countries (incl. waiting list)</h2><table>';
        foreach ($byCountry as $r) {
            $html .= '<tr><td>' . h(country_name($r['country'], 'en')) . '</td><td class="num">' . (int) $r['n'] . '</td><td class="num muted">' . (int) $r['q'] . ' u</td></tr>';
        }
        $html .= ($byCountry ? '' : '<tr><td class="muted">No data yet</td></tr>') . '</table></div></div>';
        $html .= '<div class="card"><h2>Latest requests</h2><div class="table"><table><thead><tr><th>Reference</th><th>Date</th><th>Name</th><th class="num">Qty</th><th>Status</th></tr></thead><tbody>';
        foreach ($recent as $r) {
            $html .= '<tr><td><a href="?p=preorder&id=' . (int) $r['id'] . '">' . h($r['reference']) . '</a>' . ($r['is_partner_lead'] ? ' <span class="pill partner">Partner</span>' : '') . '</td><td>' . h(substr($r['created_at'], 0, 16)) . '</td><td>' . h($r['first_name'] . ' ' . $r['last_name'] . ($r['organization'] ? ' · ' . $r['organization'] : '')) . '</td><td class="num">' . (int) $r['quantity'] . '</td><td><span class="pill s-' . h($r['status']) . '">' . h($statusLabels[$r['status']] ?? $r['status']) . '</span></td></tr>';
        }
        $html .= ($recent ? '' : '<tr><td colspan="5" class="muted">No requests yet.</td></tr>') . '</tbody></table></div></div>';
        layout('Dashboard', $html);
}

/* ------------------------------------------------------------------ */
/* Layout                                                               */
/* ------------------------------------------------------------------ */
function layout(string $title, string $content, bool $nav = true): void
{
    $flash = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    $p = q('p', 'dashboard');
    $links = ['dashboard' => 'Dashboard', 'preorders' => 'Pre-orders', 'waitlist' => 'Waiting list', 'batches' => 'Batches', 'privacy' => 'Data & privacy', 'account' => 'Account'];
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>' . h($title) . ' — MOTUS admin</title><style>'
        . ':root{--o:#0B0D0F;--g:#202428;--g2:#2b3036;--a:#F5F5F3;--gl:#8CBCCB;--or:#FF793F;--m:#9AA3AD;--l:#2C3137}'
        . '*{box-sizing:border-box}body{margin:0;background:var(--o);color:var(--a);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}a{color:var(--or)}'
        . 'header{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;padding:14px 24px;border-bottom:1px solid var(--l);background:var(--g)}'
        . '.brand{letter-spacing:.42em;font-weight:300}.brand small{letter-spacing:.1em;color:var(--m);margin-left:8px}nav{display:flex;flex-wrap:wrap;gap:4px}nav a{color:var(--a);text-decoration:none;padding:8px 12px;border-radius:999px}nav a.on,nav a:hover{background:var(--g2)}'
        . 'main{max-width:1280px;margin:0 auto;padding:24px}h1{font-size:26px;margin:0 0 20px;text-transform:uppercase;letter-spacing:.02em}h2{font-size:16px;margin:0 0 12px;color:var(--gl);text-transform:uppercase;letter-spacing:.08em}'
        . '.card{background:var(--g);border:1px solid var(--l);border-radius:14px;padding:20px;margin-bottom:20px}.narrow{max-width:440px;margin:40px auto}.danger{border-color:#6b2a16}'
        . 'label{display:block;margin:0 0 14px;font-size:13px;color:var(--m)}label.inline{display:inline-flex;align-items:center;gap:6px;margin:0}'
        . 'input,select,textarea{display:block;width:100%;margin-top:6px;background:var(--o);color:var(--a);border:1px solid #3a4047;border-radius:10px;padding:10px 12px;font:inherit}label.inline input{width:auto;margin:0}'
        . 'input:focus,select:focus,textarea:focus,a:focus,button:focus{outline:2px solid var(--or);outline-offset:2px}'
        . '.btn{display:inline-block;background:var(--or);color:var(--o);border:0;border-radius:999px;padding:10px 18px;font-weight:600;cursor:pointer;text-decoration:none;font:inherit;font-weight:600}.btn.ghost{background:transparent;color:var(--a);border:1px solid #3a4047}.btn.red{background:#d2452b;color:#fff}.linkbtn{background:none;border:0;color:var(--a);cursor:pointer;font:inherit;padding:8px 12px}'
        . '.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.filters input,.filters select{width:auto;min-width:160px;margin:0}.filters input[name=q]{flex:1;min-width:240px}'
        . '.table{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{padding:9px 10px;border-bottom:1px solid var(--l);text-align:left;vertical-align:top}th{font-size:12px;color:var(--m);text-transform:uppercase;letter-spacing:.06em}.num{text-align:right;white-space:nowrap}'
        . '.muted{color:var(--m)}.pill{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--g2);font-size:12px;white-space:nowrap}.pill.partner{background:#183a44;color:var(--gl)}.s-new{background:#4a2a1a;color:#ffb08f}.s-confirmed,.s-shipped{background:#1d3b2a;color:#9be0b4}.s-cancelled{background:#3a2020;color:#e9a0a0}'
        . '.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:20px}.kpi{background:var(--g);border:1px solid var(--l);border-radius:14px;padding:16px}.kpi span{display:block;color:var(--m);font-size:12px;text-transform:uppercase;letter-spacing:.06em}.kpi strong{font-size:30px}.kpi.accent{border-color:var(--or)}.kpi a{color:var(--a);text-decoration:none}'
        . '.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}'
        . 'dl{display:grid;grid-template-columns:minmax(120px,180px) 1fr;gap:6px 14px;margin:0}dt{color:var(--m);text-transform:capitalize}dd{margin:0;word-break:break-word}'
        . '.flash{padding:12px 16px;border-radius:10px;margin-bottom:16px;background:#1d3b2a}.flash.err,.err{background:#3a2020;padding:10px 14px;border-radius:10px}.warn{background:#4a3a1a;padding:10px 14px;border-radius:10px}.mt{margin-top:12px}.pager{margin-top:12px}code{background:var(--o);padding:1px 6px;border-radius:6px}'
        . '</style></head><body><header><div class="brand">MOTUS<small>ADMIN</small></div>';
    if ($nav) {
        echo '<nav aria-label="Admin">';
        foreach ($links as $k => $label) {
            $on = ($p === $k) || ($k === 'preorders' && $p === 'preorder') || ($k === 'waitlist' && $p === 'waitlist_entry');
            echo '<a href="?p=' . $k . '"' . ($on ? ' class="on" aria-current="page"' : '') . '>' . h($label) . '</a>';
        }
        echo '<form method="post" action="?p=logout" style="display:inline">' . csrf_field() . '<button class="linkbtn">Sign out</button></form></nav>';
    }
    echo '</header><main><h1>' . h($title) . '</h1>';
    if ($flash) {
        echo '<div class="flash' . ($flash[1] === 'err' ? ' err' : '') . '" role="status">' . h($flash[0]) . '</div>';
    }
    echo $content . '</main></body></html>';
}
