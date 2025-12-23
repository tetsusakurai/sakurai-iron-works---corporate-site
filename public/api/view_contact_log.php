<?php
/**
 * お問い合わせフォームの送信ログ閲覧スクリプト
 * 
 * contact.php で作成されたカスタムログファイルを表示します
 * 
 * 注意：このスクリプトは確認用です。確認後は削除してください。
 */

header('Content-Type: text/html; charset=UTF-8');

$log_file = __DIR__ . '/contact_log.txt';
$search_term = isset($_GET['search']) ? $_GET['search'] : '';

?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>お問い合わせフォーム送信ログ</title>
    <style>
        body {
            font-family: 'メイリオ', Meiryo, sans-serif;
            max-width: 1200px;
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
        .warning {
            background: #fff3cd;
            border: 1px solid #ffc107;
            padding: 15px;
            border-radius: 4px;
            margin-bottom: 20px;
        }
        .success {
            color: #28a745;
            font-weight: bold;
        }
        .error {
            color: #dc3545;
            font-weight: bold;
        }
        .log-content {
            background: #2d2d2d;
            color: #f8f8f2;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            max-height: 600px;
            overflow-y: auto;
        }
        .search-box {
            margin: 20px 0;
            padding: 15px;
            background: #e9ecef;
            border-radius: 4px;
        }
        .search-box input {
            padding: 8px;
            width: 300px;
            font-size: 14px;
        }
        .search-box button {
            padding: 8px 15px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        }
        .stats {
            display: flex;
            gap: 20px;
            margin: 20px 0;
            padding: 15px;
            background: #e9ecef;
            border-radius: 4px;
        }
        .stat-item {
            flex: 1;
        }
        .stat-value {
            font-size: 24px;
            font-weight: bold;
            color: #007bff;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📋 お問い合わせフォーム送信ログ</h1>
        
        <div class="warning">
            <strong>⚠️ セキュリティ警告</strong><br>
            このスクリプトは確認用です。確認が完了したら必ず削除してください。
        </div>
        
        <?php
        if (file_exists($log_file) && is_readable($log_file)) {
            $content = file_get_contents($log_file);
            $lines = explode("\n", trim($content));
            
            // 統計情報
            $total_count = count(array_filter($lines));
            $success_count = count(array_filter($lines, function($line) {
                return stripos($line, 'SUCCESS') !== false;
            }));
            $failed_count = count(array_filter($lines, function($line) {
                return stripos($line, 'FAILED') !== false;
            }));
            
            echo '<div class="stats">';
            echo '<div class="stat-item"><div class="stat-value">' . $total_count . '</div><div>総送信数</div></div>';
            echo '<div class="stat-item"><div class="stat-value" style="color: #28a745;">' . $success_count . '</div><div>成功</div></div>';
            echo '<div class="stat-item"><div class="stat-value" style="color: #dc3545;">' . $failed_count . '</div><div>失敗</div></div>';
            echo '</div>';
            
            echo '<div class="search-box">';
            echo '<form method="GET">';
            echo '<label for="search">ログ内を検索: </label>';
            echo '<input type="text" id="search" name="search" value="' . htmlspecialchars($search_term) . '" placeholder="Email, 名前, SUCCESS, FAILED など">';
            echo '<button type="submit">検索</button>';
            if (!empty($search_term)) {
                echo ' <a href="?" style="margin-left: 10px;">クリア</a>';
            }
            echo '</form>';
            echo '</div>';
            
            // 検索フィルタリング
            if (!empty($search_term)) {
                $filtered_lines = array_filter($lines, function($line) use ($search_term) {
                    return stripos($line, $search_term) !== false;
                });
                $display_lines = $filtered_lines;
            } else {
                // 最新の100件を表示
                $display_lines = array_slice(array_reverse($lines), 0, 100);
            }
            
            if (empty($display_lines)) {
                echo '<p class="warning">検索結果が見つかりませんでした。</p>';
            } else {
                $formatted_content = '';
                foreach ($display_lines as $line) {
                    if (empty(trim($line))) continue;
                    
                    $formatted_line = htmlspecialchars($line);
                    
                    // SUCCESS/FAILEDをハイライト
                    if (stripos($line, 'SUCCESS') !== false) {
                        $formatted_line = str_ireplace('SUCCESS', '<span style="background: #28a745; color: white; padding: 2px 5px; border-radius: 3px;">SUCCESS</span>', $formatted_line);
                    }
                    if (stripos($line, 'FAILED') !== false) {
                        $formatted_line = str_ireplace('FAILED', '<span style="background: #dc3545; color: white; padding: 2px 5px; border-radius: 3px;">FAILED</span>', $formatted_line);
                    }
                    
                    // 検索語をハイライト
                    if (!empty($search_term)) {
                        $formatted_line = str_ireplace($search_term, '<span style="background: yellow; color: black;">' . htmlspecialchars($search_term) . '</span>', $formatted_line);
                    }
                    
                    $formatted_content .= $formatted_line . "\n";
                }
                
                echo '<div class="log-content">';
                echo '<pre>' . nl2br($formatted_content) . '</pre>';
                echo '</div>';
            }
            
            echo '<p style="margin-top: 20px; color: #666; font-size: 14px;">';
            echo '<strong>ログファイル:</strong> <code>' . htmlspecialchars($log_file) . '</code><br>';
            echo '<strong>最終更新:</strong> ' . date('Y-m-d H:i:s', filemtime($log_file));
            echo '</p>';
            
        } else {
            echo '<div class="warning">';
            echo '<h3>ログファイルが見つかりません</h3>';
            echo '<p>ログファイル: <code>' . htmlspecialchars($log_file) . '</code></p>';
            echo '<p>お問い合わせフォームから送信を行うと、このログファイルが作成されます。</p>';
            echo '<p>まだお問い合わせフォームから送信していない場合は、一度テスト送信を行ってください。</p>';
            echo '</div>';
        }
        ?>
    </div>
</body>
</html>




