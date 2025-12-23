<?php
/**
 * メール送信設定の確認スクリプト
 * 
 * 使用方法：
 * ブラウザで https://your-domain.com/api/check_mail_setting.php にアクセス
 * 
 * 注意：確認後はセキュリティのため削除してください
 */

header('Content-Type: text/html; charset=UTF-8');
?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>メール送信設定確認</title>
    <style>
        body {
            font-family: 'メイリオ', Meiryo, sans-serif;
            max-width: 900px;
            margin: 40px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            border-bottom: 3px solid #007bff;
            padding-bottom: 10px;
        }
        .section {
            margin: 30px 0;
            padding: 20px;
            background: #f8f9fa;
            border-left: 4px solid #007bff;
        }
        .section h2 {
            margin-top: 0;
            color: #007bff;
        }
        .success {
            color: #28a745;
            font-weight: bold;
        }
        .error {
            color: #dc3545;
            font-weight: bold;
        }
        .warning {
            color: #ffc107;
            font-weight: bold;
        }
        .info {
            color: #17a2b8;
        }
        pre {
            background: #2d2d2d;
            color: #f8f8f2;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            font-size: 13px;
        }
        .test-button {
            background: #007bff;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 16px;
            margin-top: 10px;
        }
        .test-button:hover {
            background: #0056b3;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📧 メール送信設定確認</h1>
        
        <?php
        // 1. PHPメール関数の確認
        echo '<div class="section">';
        echo '<h2>1. PHPメール関数の確認</h2>';
        
        $mailFunctions = [
            'mail' => function_exists('mail'),
            'mb_send_mail' => function_exists('mb_send_mail'),
            'mb_language' => function_exists('mb_language'),
            'mb_internal_encoding' => function_exists('mb_internal_encoding'),
        ];
        
        foreach ($mailFunctions as $func => $exists) {
            $status = $exists ? '<span class="success">✓ 利用可能</span>' : '<span class="error">✗ 利用不可</span>';
            echo "<p>{$func}(): {$status}</p>";
        }
        echo '</div>';
        
        // 2. メールサーバー設定の確認
        echo '<div class="section">';
        echo '<h2>2. メールサーバー設定の確認</h2>';
        
        $sendmail_path = ini_get('sendmail_path');
        $smtp = ini_get('SMTP');
        $smtp_port = ini_get('smtp_port');
        $sendmail_from = ini_get('sendmail_from');
        
        echo '<p><strong>sendmail_path:</strong> ' . ($sendmail_path ?: '<span class="warning">未設定（デフォルト使用）</span>') . '</p>';
        echo '<p><strong>SMTP:</strong> ' . ($smtp ?: '<span class="warning">未設定</span>') . '</p>';
        echo '<p><strong>SMTP Port:</strong> ' . ($smtp_port ?: '<span class="warning">未設定</span>') . '</p>';
        echo '<p><strong>sendmail_from:</strong> ' . ($sendmail_from ?: '<span class="warning">未設定</span>') . '</p>';
        echo '</div>';
        
        // 3. サーバー情報
        echo '<div class="section">';
        echo '<h2>3. サーバー情報</h2>';
        echo '<p><strong>PHP Version:</strong> ' . phpversion() . '</p>';
        echo '<p><strong>Server Software:</strong> ' . ($_SERVER['SERVER_SOFTWARE'] ?? '不明') . '</p>';
        echo '<p><strong>Server Name:</strong> ' . ($_SERVER['SERVER_NAME'] ?? '不明') . '</p>';
        echo '</div>';
        
        // 4. メールアドレスの確認
        echo '<div class="section">';
        echo '<h2>4. 使用中のメールアドレス</h2>';
        $to = 'tetsumasakurai@sakurai-tekko.jp';
        $from = 'tetsumasakurai@sakurai-tekko.jp';
        
        echo '<p><strong>宛先（To）:</strong> ' . htmlspecialchars($to) . '</p>';
        echo '<p><strong>送信元（From）:</strong> ' . htmlspecialchars($from) . '</p>';
        echo '<p class="info">※ Xserverでは、Fromアドレスはサーバー上に実在するメールアドレスである必要があります</p>';
        echo '</div>';
        
        // 5. テストメール送信
        echo '<div class="section">';
        echo '<h2>5. テストメール送信</h2>';
        
        if (isset($_POST['send_test'])) {
            echo '<div style="padding: 15px; background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; margin-bottom: 15px;">';
            echo '<strong>テストメール送信を実行中...</strong><br>';
            
            $testSubject = '【テスト】メール送信確認 - ' . date('Y-m-d H:i:s');
            $testBody = "これはメール送信機能のテストメールです。\n\n";
            $testBody .= "送信日時: " . date('Y-m-d H:i:s') . "\n";
            $testBody .= "サーバー: " . ($_SERVER['SERVER_NAME'] ?? '不明') . "\n";
            
            $testHeaders = [];
            $testHeaders[] = "From: {$from}";
            $testHeaders[] = "Reply-To: {$from}";
            $testHeaders[] = "MIME-Version: 1.0";
            $testHeaders[] = "Content-Type: text/plain; charset=UTF-8";
            
            $testResult = mb_send_mail($to, $testSubject, $testBody, implode("\r\n", $testHeaders), "-f{$from}");
            
            if ($testResult) {
                echo '<p class="success">✓ mb_send_mail() が true を返しました</p>';
                echo '<p class="warning">※ true が返されても、実際にメールが届くとは限りません</p>';
                echo '<p class="info">以下の点を確認してください：</p>';
                echo '<ul>';
                echo '<li>受信メールボックス（' . htmlspecialchars($to) . '）を確認</li>';
                echo '<li>スパムフォルダを確認</li>';
                echo '<li>Xserverのエラーログを確認</li>';
                echo '</ul>';
            } else {
                echo '<p class="error">✗ mb_send_mail() が false を返しました</p>';
                $error = error_get_last();
                if ($error) {
                    echo '<pre>' . htmlspecialchars(print_r($error, true)) . '</pre>';
                }
            }
            echo '</div>';
        }
        
        echo '<form method="POST">';
        echo '<button type="submit" name="send_test" class="test-button">テストメールを送信</button>';
        echo '</form>';
        echo '</div>';
        
        // 6. エラーログの場所確認
        echo '<div class="section">';
        echo '<h2>6. エラーログの場所確認</h2>';
        
        $error_log_path = ini_get('error_log');
        $log_errors = ini_get('log_errors');
        
        echo '<p><strong>error_log設定:</strong> ' . ($error_log_path ?: '<span class="warning">未設定（デフォルト使用）</span>') . '</p>';
        echo '<p><strong>log_errors:</strong> ' . ($log_errors ? '<span class="success">有効</span>' : '<span class="error">無効</span>') . '</p>';
        
        if (!$error_log_path) {
            echo '<p class="info">※ error_logが未設定の場合、XServerでは通常以下の場所にログが保存されます：</p>';
            echo '<ul>';
            echo '<li><code>/home/[サーバーID]/log/error_log</code></li>';
            echo '<li><code>/home/[サーバーID]/log/php_error.log</code></li>';
            echo '<li><code>/home/[サーバーID]/log/apache_error.log</code></li>';
            echo '</ul>';
            echo '<p class="info">サーバーIDはサーバーパネルのトップページ（xs797253など）に表示されています。</p>';
        }
        
        echo '<h3>XServerでログを確認する方法：</h3>';
        echo '<ol>';
        echo '<li><strong>ファイルマネージャーから確認（推奨）</strong><br>';
        echo 'パネルトップ上部の「ファイルマネージャ」ボタンをクリック → <code>/home/xs797253/log/</code> を確認</li>';
        echo '<li><strong>サーバーメニューから確認</strong><br>';
        echo '左メニューの「サーバー」をクリック → 「エラーログ」を探す</li>';
        echo '<li><strong>ログファイル内で検索</strong><br>';
        echo '以下のキーワードで検索: <code>Mail Send Attempt</code>, <code>Contact form submission</code></li>';
        echo '</ol>';
        echo '</div>';
        
        // 7. 確認チェックリスト
        echo '<div class="section">';
        echo '<h2>7. 確認チェックリスト</h2>';
        echo '<p>以下の項目を順番に確認してください：</p>';
        echo '<ol style="line-height: 2;">';
        echo '<li><strong>メールアドレスの実在確認</strong><br>';
        echo 'Xserverのサーバーパネルで <code>' . htmlspecialchars($from) . '</code> が存在することを確認</li>';
        echo '<li><strong>スパムフォルダの確認</strong><br>';
        echo '受信メールボックス（' . htmlspecialchars($to) . '）のスパム/迷惑メールフォルダを確認</li>';
        echo '<li><strong>エラーログの確認</strong><br>';
        echo 'ファイルマネージャーから <code>/home/xs797253/log/</code> を確認<br>';
        echo 'ログに「Mail Send Attempt」という文字列を検索</li>';
        echo '<li><strong>SPF/DKIM/DMARCの確認</strong><br>';
                    echo 'Xserverサーバーパネルでドメイン（sakurai-tekko.jp）のDNS設定を確認</li>';
        echo '<li><strong>メールサーバーの状態確認</strong><br>';
        echo 'Xserverサーバーパネルでメールサーバーの状態を確認</li>';
        echo '</ol>';
        echo '</div>';
        ?>
        
        <div class="section">
            <h2>8. エラーログの確認方法（詳細）</h2>
            <p><strong>Xserverでのエラーログ確認手順：</strong></p>
            <ol>
                <li>Xserverのサーバーパネルにログイン</li>
                <li>「ログ」メニューをクリック</li>
                <li>「エラーログ」を選択</li>
                <li>ログファイルをダウンロードまたは表示</li>
                <li>「Mail Send Attempt」で検索して、メール送信時のログを確認</li>
            </ol>
            <p class="info">ログには以下の情報が記録されます：</p>
            <pre>=== Mail Send Attempt ===
To: tetsumasakurai@sakurai-tekko.jp
From: tetsumasakurai@sakurai-tekko.jp
Subject: 【HP】お問い合わせ
Sendmail path: ...
SMTP: ...
Contact form submission - Name: ... Email: ... Send result: success/failed</pre>
        </div>
        
        <div class="section">
            <h2>9. SPF/DKIM/DMARCの確認方法</h2>
            <p><strong>DNSレコードの確認：</strong></p>
            <ol>
                <li>Xserverのサーバーパネル → 「DNSレコード設定」を確認</li>
                <li>SPFレコードが正しく設定されているか確認</li>
                <li>必要に応じて、オンラインツールで確認：
                    <ul>
                        <li><a href="https://mxtoolbox.com/spf.aspx" target="_blank">MXToolbox SPF Checker</a></li>
                        <li><a href="https://mxtoolbox.com/DKIM.aspx" target="_blank">MXToolbox DKIM Checker</a></li>
                    </ul>
                </li>
            </ol>
        </div>
        
        <div style="margin-top: 40px; padding: 20px; background: #fff3cd; border-left: 4px solid #ffc107;">
            <h3 style="margin-top: 0;">⚠️ セキュリティ注意</h3>
            <p>このファイルは確認用です。確認が完了したら、セキュリティのため削除してください。</p>
        </div>
    </div>
</body>
</html>




