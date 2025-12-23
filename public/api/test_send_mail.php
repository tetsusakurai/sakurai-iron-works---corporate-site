<?php
/**
 * メール送信テストスクリプト
 * 
 * 実際にメールを送信して、届くかどうか確認します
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

// 設定
$smtp_host = 'sv16572.xserver.jp';
$smtp_port = 587;
$smtp_secure = 'tls';
$smtp_username = 'tetsumasakurai@sakurai-tekko.jp';
$smtp_password = 'Tetsuma82';

// テスト用のメールアドレス（変更してください）
$test_to = isset($_GET['to']) ? $_GET['to'] : 'tetsumasakurai@sakurai-tekko.jp';

?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>メール送信テスト</title>
    <style>
        body {
            font-family: 'メイリオ', Meiryo, sans-serif;
            max-width: 800px;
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
        .form-group {
            margin: 20px 0;
        }
        label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        input {
            width: 100%;
            padding: 8px;
            font-size: 14px;
            border: 1px solid #ddd;
            border-radius: 4px;
        }
        button {
            background: #007bff;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 16px;
        }
        button:hover {
            background: #0056b3;
        }
        .result {
            margin: 20px 0;
            padding: 15px;
            border-radius: 4px;
        }
        .success {
            background: #d4edda;
            border: 1px solid #c3e6cb;
            color: #155724;
        }
        .error {
            background: #f8d7da;
            border: 1px solid #f5c6cb;
            color: #721c24;
        }
        .info {
            background: #d1ecf1;
            border: 1px solid #bee5eb;
            color: #0c5460;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📧 メール送信テスト</h1>
        
        <div class="info">
            <strong>💡 重要:</strong> 同じメールアドレス（FromとToが同じ）への送信は、メールサーバーによってブロックされる場合があります。<br>
            別のメールアドレス（Gmail、Outlookなど）に送信してテストしてください。
        </div>
        
        <form method="GET">
            <div class="form-group">
                <label for="to">送信先メールアドレス:</label>
                <input type="email" id="to" name="to" value="<?php echo htmlspecialchars($test_to); ?>" required>
                <small>例: your-email@gmail.com</small>
            </div>
            <button type="submit">テストメールを送信</button>
        </form>
        
        <?php
        if (isset($_GET['to']) && filter_var($_GET['to'], FILTER_VALIDATE_EMAIL)) {
            $to = $_GET['to'];
            
            echo '<div class="result">';
            echo '<h3>送信結果</h3>';
            
            $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
            $debug_output = '';
            
            try {
                $mail->isSMTP();
                $mail->Host = $smtp_host;
                $mail->SMTPAuth = true;
                $mail->Username = $smtp_username;
                $mail->Password = $smtp_password;
                $mail->SMTPSecure = $smtp_secure;
                $mail->Port = $smtp_port;
                $mail->CharSet = 'UTF-8';
                $mail->Encoding = 'base64';
                
                $mail->SMTPDebug = 2;
                $mail->Debugoutput = function($str, $level) use (&$debug_output) {
                    $debug_output .= $str . "\n";
                };
                
                $mail->setFrom($smtp_username, '櫻井鉄工所 テスト送信');
                $mail->addAddress($to);
                
                $mail->Subject = '【テスト】メール送信確認 - ' . date('Y-m-d H:i:s');
                $mail->Body = "これはメール送信機能のテストメールです。\n\n";
                $mail->Body .= "送信日時: " . date('Y-m-d H:i:s') . "\n";
                $mail->Body .= "サーバー: " . $smtp_host . "\n";
                $mail->Body .= "\nこのメールが届いていれば、メール送信機能は正常に動作しています。";
                
                $mail->send();
                
                echo '<div class="success">';
                echo '<strong>✓ メール送信成功</strong><br>';
                echo "送信先: " . htmlspecialchars($to) . "<br>";
                echo "送信日時: " . date('Y-m-d H:i:s') . "<br>";
                echo "<p>メールボックス（受信トレイとスパムフォルダ）を確認してください。</p>";
                echo '</div>';
                
                echo '<details style="margin-top: 15px;">';
                echo '<summary style="cursor: pointer; font-weight: bold;">デバッグログを表示</summary>';
                echo '<pre style="background: #2d2d2d; color: #f8f8f2; padding: 15px; border-radius: 4px; overflow-x: auto; font-size: 12px; margin-top: 10px;">';
                echo htmlspecialchars($debug_output);
                echo '</pre>';
                echo '</details>';
                
            } catch (\PHPMailer\PHPMailer\Exception $e) {
                echo '<div class="error">';
                echo '<strong>✗ メール送信失敗</strong><br>';
                echo "エラー: " . htmlspecialchars($mail->ErrorInfo ?: $e->getMessage()) . "<br>";
                echo '</div>';
                
                echo '<details style="margin-top: 15px;">';
                echo '<summary style="cursor: pointer; font-weight: bold;">デバッグログを表示</summary>';
                echo '<pre style="background: #2d2d2d; color: #f8f8f2; padding: 15px; border-radius: 4px; overflow-x: auto; font-size: 12px; margin-top: 10px;">';
                echo htmlspecialchars($debug_output);
                echo '</pre>';
                echo '</details>';
            }
            
            echo '</div>';
        }
        ?>
    </div>
</body>
</html>




