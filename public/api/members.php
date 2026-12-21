<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 2) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 2) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 2) . '/private/lib/members.php';
require_once dirname(__DIR__, 2) . '/private/lib/payments.php';
require_once dirname(__DIR__, 2) . '/private/lib/policy.php';
require_once dirname(__DIR__, 2) . '/private/lib/spam.php';
require_once dirname(__DIR__, 2) . '/private/lib/orders_rate_limit.php';
require_once dirname(__DIR__, 2) . '/private/lib/order_mailer.php';
require_once dirname(__DIR__, 2) . '/private/lib/logger.php';

$action = trim((string) ($_GET['action'] ?? 'session'));
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $config = contact_load_config();
} catch (Throwable $e) {
    orders_json_error(503, 'server_misconfigured', '一時的に利用できません。お電話にてご連絡ください。');
}

function members_rate_limit(array $config, string $kind, string $email): void
{
    if (!contact_ensure_data_dir()) {
        orders_json_error(503, 'server_misconfigured', '一時的に利用できません。');
    }
    $secret = $config['hmac_secret'] ?? '';
    $ip = contact_client_ip();
    if ($ip === '') {
        orders_json_error(403, 'forbidden', '送信できませんでした。');
    }
    orders_rate_limit_keys(
        [
            'member_' . $kind . '_ip:' . contact_ip_key($ip, $secret),
            'member_' . $kind . '_email:' . contact_email_key($email, $secret),
        ],
        'too_many_requests',
        '試行回数が多すぎます。しばらくしてから再度お試しください。',
        900,
        10
    );
}

function members_validate_profile(array $body, bool $requireAll): array
{
    $company = trim((string) ($body['company_name'] ?? ''));
    $person = trim((string) ($body['contact_person'] ?? ''));
    $phone = trim((string) ($body['phone'] ?? ''));
    $address = trim((string) ($body['shipping_address'] ?? ''));
    if ($requireAll && ($person === '' || $phone === '' || $address === '')) {
        orders_json_error(400, 'validation', '担当者名・電話・住所（返送先）を入力してください。');
    }
    if (mb_strlen($company) > 255 || mb_strlen($person) > 128 || mb_strlen($phone) > 64 || mb_strlen($address) > 1000) {
        orders_json_error(400, 'validation', '入力が長すぎます。');
    }
    return [$company, $person, $phone, $address];
}

try {
    if ($action === 'session' && $method === 'GET') {
        $member = members_current();
        orders_json_ok([
            'authenticated' => $member !== null,
            'member' => $member ? members_public($member) : null,
            'csrfToken' => members_csrf_token(),
            'stripeConfigured' => stripe_is_configured($config),
        ]);
    }

    if ($method !== 'POST') {
        orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
    }
    contact_check_origin($config);
    members_csrf_validate();
    $body = orders_read_json_body();

    if ($action === 'register') {
        $email = members_normalize_email((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        [$company, $person, $phone, $address] = members_validate_profile($body, true);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            orders_json_error(400, 'validation', 'メールアドレスの形式が正しくありません。');
        }
        if (mb_strlen($password) < 8) {
            orders_json_error(400, 'validation', 'パスワードは8文字以上にしてください。');
        }
        members_rate_limit($config, 'register', $email);
        $stmt = orders_db()->prepare('SELECT id FROM members WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            orders_json_error(409, 'email_taken', 'このメールアドレスは登録済みです。ログインしてください。');
        }
        $stmt = orders_db()->prepare(
            'INSERT INTO members (email, password_hash, company_name, contact_person, phone, shipping_address)
             VALUES (?,?,?,?,?,?)'
        );
        $stmt->execute([
            $email,
            password_hash($password, PASSWORD_DEFAULT),
            $company !== '' ? $company : null,
            $person,
            $phone,
            $address,
        ]);
        $id = (int) orders_db()->lastInsertId();
        members_login_session($id);
        orders_json_ok(['member' => members_public(members_current()), 'csrfToken' => members_csrf_token()]);
    }

    if ($action === 'login') {
        $email = members_normalize_email((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        if ($email === '' || $password === '') {
            orders_json_error(400, 'validation', 'メールアドレスとパスワードを入力してください。');
        }
        members_rate_limit($config, 'login', $email);
        $stmt = orders_db()->prepare('SELECT id, password_hash FROM members WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($password, (string) $row['password_hash'])) {
            orders_json_error(401, 'invalid_credentials', 'メールアドレスまたはパスワードが正しくありません。');
        }
        if (password_needs_rehash((string) $row['password_hash'], PASSWORD_DEFAULT)) {
            orders_db()->prepare('UPDATE members SET password_hash = ? WHERE id = ?')
                ->execute([password_hash($password, PASSWORD_DEFAULT), (int) $row['id']]);
        }
        orders_db()->prepare('UPDATE members SET last_login_at = NOW() WHERE id = ?')->execute([(int) $row['id']]);
        members_login_session((int) $row['id']);
        orders_json_ok(['member' => members_public(members_current()), 'csrfToken' => members_csrf_token()]);
    }

    if ($action === 'logout') {
        members_logout();
        orders_json_ok();
    }

    if ($action === 'password_reset_request') {
        $email = members_normalize_email((string) ($body['email'] ?? ''));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            orders_json_error(400, 'validation', 'メールアドレスの形式が正しくありません。');
        }
        members_rate_limit($config, 'reset', $email);
        $stmt = orders_db()->prepare('SELECT id FROM members WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        if ($row) {
            $token = bin2hex(random_bytes(32));
            orders_db()->prepare(
                'UPDATE member_password_resets SET used_at = NOW() WHERE member_id = ? AND used_at IS NULL'
            )->execute([(int) $row['id']]);
            orders_db()->prepare(
                'INSERT INTO member_password_resets (member_id, token_hash, expires_at)
                 VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))'
            )->execute([(int) $row['id'], hash('sha256', $token)]);
            $url = members_site_origin($config) . '/password-reset?token=' . $token;
            $plain = "パスワード再設定のご案内です。\n\n以下のリンクから1時間以内に新しいパスワードを設定してください。\n{$url}\n\n心当たりがない場合は、このメールを破棄してください。\n\n櫻井鉄工所\n0289-62-0511（平日8:00〜17:00）";
            try {
                orders_send_phpmailer(
                    $config,
                    $email,
                    '【櫻井鉄工所】パスワード再設定のご案内',
                    '<pre style="font-family:Meiryo,sans-serif;white-space:pre-wrap;">' . htmlspecialchars($plain, ENT_QUOTES, 'UTF-8') . '</pre>',
                    $plain
                );
            } catch (Throwable $mailErr) {
                contact_write_log('member_reset_mail_failed', $mailErr->getMessage(), 0, 0);
            }
        }
        // 登録有無を漏らさない
        orders_json_ok(['message' => '登録済みのメールアドレスの場合、再設定リンクを送信しました。']);
    }

    if ($action === 'password_reset') {
        $token = trim((string) ($body['token'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        if ($token === '' || mb_strlen($password) < 8) {
            orders_json_error(400, 'validation', 'パスワードは8文字以上にしてください。');
        }
        members_rate_limit($config, 'reset_confirm', hash('sha256', $token));
        $pdo = orders_db();
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT id, member_id FROM member_password_resets
             WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1 FOR UPDATE'
        );
        $stmt->execute([hash('sha256', $token)]);
        $row = $stmt->fetch();
        if (!$row) {
            $pdo->rollBack();
            orders_json_error(400, 'invalid_token', 'リンクが無効か、有効期限が切れています。再度お手続きください。');
        }
        $pdo->prepare('UPDATE members SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), (int) $row['member_id']]);
        $pdo->prepare('UPDATE member_password_resets SET used_at = NOW() WHERE id = ?')
            ->execute([(int) $row['id']]);
        $pdo->commit();
        members_login_session((int) $row['member_id']);
        orders_json_ok(['member' => members_public(members_current()), 'csrfToken' => members_csrf_token()]);
    }

    // 以降はログイン必須
    $member = members_current();
    if (!$member) {
        orders_json_error(401, 'unauthorized', 'ログインが必要です。');
    }

    if ($action === 'update') {
        [$company, $person, $phone, $address] = members_validate_profile($body, true);
        orders_db()->prepare(
            'UPDATE members SET company_name = ?, contact_person = ?, phone = ?, shipping_address = ? WHERE id = ?'
        )->execute([$company !== '' ? $company : null, $person, $phone, $address, (int) $member['id']]);
        orders_json_ok(['member' => members_public(members_current())]);
    }

    if ($action === 'orders') {
        $stmt = orders_db()->prepare(
            'SELECT o.order_number, o.status, o.desired_delivery_date, o.confirmed_delivery_date,
                    o.quoted_amount_yen, o.confirmed_amount_yen, o.payment_method, o.payment_status,
                    o.created_at, s.name AS service_name
             FROM orders o INNER JOIN services s ON s.id = o.service_id
             WHERE o.member_id = ? ORDER BY o.created_at DESC LIMIT 200'
        );
        $stmt->execute([(int) $member['id']]);
        orders_json_ok([
            'orders' => $stmt->fetchAll(),
            'statusLabels' => orders_status_labels(),
            'paymentMethodLabels' => orders_payment_method_labels(),
            'paymentStatusLabels' => orders_payment_status_labels(),
        ]);
    }

    orders_json_error(404, 'not_found', '不明な操作です。');
} catch (PDOException $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    contact_write_log('member_api_db_error', $e->getMessage(), 0, 0);
    orders_json_error(503, 'server_error', '一時的に利用できません。しばらくしてから再度お試しください。');
} catch (Throwable $e) {
    contact_write_log('member_api_error', $e->getMessage(), 0, 0);
    orders_json_error(500, 'server_error', '処理に失敗しました。しばらくしてから再度お試しください。');
}
