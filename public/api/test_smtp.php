<?php
/**
 * SMTP接続テストスクリプト
 * 
 * XServerのSMTP設定をテストします
 */

header('Content-Type: text/html; charset=UTF-8');

// PHPMailerの読み込み
$phpmailer_path = __DIR__ . '/phpmailer/src/Exception.php';
if (!file_exists($phpmailer_path)) {
    die('PHPMailerが見つかりません。');
}

require_once __DIR__ . '/phpmailer/src/Exception.php';
require_once __DIR__ . '/phpmailer/src/PHPMailer.php';
require_once __DIR__ . '/phpmailer/src/SMTP.php';

// 設定（contact.phpと同じ設定を使用）
$smtp_host = 'sv16572.xserver.jp';
$smtp_username = 'tetsumasakurai@sakurai-tekko.jp';
$smtp_password = 'Tetsuma82';

// テストする設定の組み合わせ
$test_configs = [
    ['port' => 587, 'secure' => 'tls', 'name' => 'ポート587 + TLS'],
    ['port' => 465, 'secure' => 'ssl', 'name' => 'ポート465 + SSL'],
    ['port' => 587, 'secure' => false, 'name' => 'ポート587（暗号化なし）'],
];

?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SMTP接続テスト</title>
    <style>
        body {
            font-family: 'メイリオ', Meiryo, sans-serif;
            max-width: 1000px;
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
        .test-result {
            margin: 20px 0;
            padding: 15px;
            border-radius: 4px;
            border-left: 4px solid #007bff;
            background: #f8f9fa;
        }
        .success {
            border-left-color: #28a745;
            background: #d4edda;
        }
        .error {
            border-left-color: #dc3545;
            background: #f8d7da;
        }
        .debug {
            background: #2d2d2d;
            color: #f8f8f2;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            margin-top: 10px;
            white-space: pre-wrap;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 SMTP接続テスト</h1>
        <p><strong>SMTPサーバー:</strong> <?php echo htmlspecialchars($smtp_host); ?></p>
        <p><strong>ユーザー名:</strong> <?php echo htmlspecialchars($smtp_username); ?></p>
        
        <?php
        foreach ($test_configs as $config) {
            echo '<div class="test-result">';
            echo '<h3>' . htmlspecialchars($config['name']) . '</h3>';
            
            // 完全修飾名でPHPMailerをインスタンス化
            $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
            $debug_output = '';
            
            try {
                $mail->isSMTP();
                $mail->Host = $smtp_host;
                $mail->SMTPAuth = true;
                $mail->Username = $smtp_username;
                $mail->Password = $smtp_password;
                $mail->Port = $config['port'];
                
                if ($config['secure']) {
                    $mail->SMTPSecure = $config['secure'];
                }
                
                // デバッグ出力をキャプチャ
                $mail->SMTPDebug = 2;
                $mail->Debugoutput = function($str, $level) use (&$debug_output) {
                    $debug_output .= $str . "\n";
                };
                
                // テスト接続（実際にメールを送信せずに接続だけ確認）
                $mail->smtpConnect();
                
                echo '<div class="success">✓ 接続成功</div>';
                echo '<div class="debug">' . htmlspecialchars($debug_output) . '</div>';
                
                $mail->smtpClose();
                
            } catch (\PHPMailer\PHPMailer\Exception $e) {
                echo '<div class="error">✗ 接続失敗</div>';
                echo '<p><strong>エラー:</strong> ' . htmlspecialchars($mail->ErrorInfo ?: $e->getMessage()) . '</p>';
                echo '<div class="debug">' . htmlspecialchars($debug_output) . '</div>';
            }
            
            echo '</div>';
        }
        ?>
        
        <div style="margin-top: 40px; padding: 20px; background: #fff3cd; border-left: 4px solid #ffc107;">
            <h3>💡 次のステップ</h3>
            <p>接続が成功した設定を <code>contact.php</code> に反映してください。</p>
            <p>すべての設定で接続が失敗する場合：</p>
            <ul>
                <li>SMTPサーバー名が正しいか確認してください（XServerのサーバーパネル → サーバー情報）</li>
                <li>メールアカウントのパスワードが正しいか確認してください</li>
                <li>XServerのSMTP認証設定を確認してください</li>
            </ul>
        </div>
    </div>
</body>
</html>
