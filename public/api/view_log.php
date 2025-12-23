<?php
/**
 * エラーログの閲覧スクリプト
 * 
 * 注意：このスクリプトは確認用です。確認後は削除してください。
 * また、本番環境ではアクセス制限をかけることを推奨します。
 */

header('Content-Type: text/html; charset=UTF-8');

// 簡単なセキュリティチェック（本番環境では適切な認証を実装してください）
// 例: 特定のIPからのみアクセス可能にする、パスワード認証を追加するなど

// XServerのログファイルの可能性のある場所を検出
function findLogPaths() {
    $paths = [];
    
    // 1. PHPのerror_log設定から取得
    $php_error_log = ini_get('error_log');
    if ($php_error_log && file_exists($php_error_log)) {
        $paths[] = $php_error_log;
    }
    
    // 2. ホームディレクトリを検出
    $home_dir = $_SERVER['HOME'] ?? $_SERVER['DOCUMENT_ROOT'] ?? '';
    if (empty($home_dir) && isset($_SERVER['DOCUMENT_ROOT'])) {
        // DOCUMENT_ROOTから推測（例: /home/xs797253/domain.com/public_html）
        if (preg_match('#^/home/([^/]+)/#', $_SERVER['DOCUMENT_ROOT'], $matches)) {
            $server_id = $matches[1];
            $home_dir = '/home/' . $server_id;
        }
    }
    
    // 3. 一般的なXServerのログパス
    if ($home_dir) {
        $possible_dirs = [
            $home_dir . '/log/',
            $home_dir . '/logs/',
            $_SERVER['DOCUMENT_ROOT'] . '/log/',
            $_SERVER['DOCUMENT_ROOT'] . '/../log/',
        ];
        
        foreach ($possible_dirs as $dir) {
            if (is_dir($dir)) {
                $paths[] = $dir;
            }
        }
    }
    
    // 4. 一般的なログファイル名
    $log_files = [
        'error_log',
        'php_error.log',
        'apache_error.log',
        'error.log',
        'php_error_log',
    ];
    
    return ['dirs' => array_unique($paths), 'files' => $log_files];
}

// ログファイルを検索
function searchLogFiles() {
    $result = [];
    $info = findLogPaths();
    
    // 1. 指定されたディレクトリ内のファイルを検索
    foreach ($info['dirs'] as $dir) {
        // ディレクトリが存在する場合、その中のファイルを一覧取得
        if (is_dir($dir) && is_readable($dir)) {
            $files = @scandir($dir);
            if ($files !== false) {
                foreach ($files as $file) {
                    if ($file === '.' || $file === '..') continue;
                    $full_path = rtrim($dir, '/') . '/' . $file;
                    if (is_file($full_path) && is_readable($full_path)) {
                        // ログファイルらしい拡張子または名前の場合
                        if (preg_match('/\.(log|txt)$/i', $file) || 
                            stripos($file, 'error') !== false || 
                            stripos($file, 'log') !== false) {
                            $result[] = $full_path;
                        }
                    }
                }
            }
        }
        
        // 2. 一般的なログファイル名を直接検索
        foreach ($info['files'] as $file) {
            $full_path = rtrim($dir, '/') . '/' . $file;
            if (file_exists($full_path) && is_readable($full_path)) {
                if (!in_array($full_path, $result)) {
                    $result[] = $full_path;
                }
            }
        }
    }
    
    // 3. ドキュメントルート内も検索
    if (isset($_SERVER['DOCUMENT_ROOT'])) {
        foreach ($info['files'] as $file) {
            $full_path = $_SERVER['DOCUMENT_ROOT'] . '/' . $file;
            if (file_exists($full_path) && is_readable($full_path)) {
                if (!in_array($full_path, $result)) {
                    $result[] = $full_path;
                }
            }
        }
    }
    
    // 4. contact_log.txtも追加（カスタムログ）
    $contact_log = __DIR__ . '/contact_log.txt';
    if (file_exists($contact_log) && is_readable($contact_log)) {
        if (!in_array($contact_log, $result)) {
            $result[] = $contact_log;
        }
    }
    
    return array_unique($result);
}

?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>エラーログ確認</title>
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
            border-bottom: 3px solid #dc3545;
            padding-bottom: 10px;
        }
        .warning {
            background: #fff3cd;
            border: 1px solid #ffc107;
            padding: 15px;
            border-radius: 4px;
            margin-bottom: 20px;
        }
        .log-file {
            margin: 20px 0;
            padding: 15px;
            background: #f8f9fa;
            border-left: 4px solid #007bff;
        }
        .log-file h2 {
            margin-top: 0;
            color: #007bff;
        }
        .log-content {
            background: #2d2d2d;
            color: #f8f8f2;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            max-height: 500px;
            overflow-y: auto;
        }
        .error {
            color: #dc3545;
        }
        .success {
            color: #28a745;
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
    </style>
</head>
<body>
    <div class="container">
        <h1>📋 エラーログ確認</h1>
        
        <div class="warning">
            <strong>⚠️ セキュリティ警告</strong><br>
            このスクリプトは確認用です。確認が完了したら必ず削除してください。<br>
            本番環境では、適切なアクセス制限（IP制限、パスワード認証など）を実装してください。
        </div>
        
        <?php
        $search_term = isset($_GET['search']) ? $_GET['search'] : '';
        
        // システム情報を表示
        echo '<div class="section" style="background: #e9ecef; padding: 15px; margin-bottom: 20px; border-left: 4px solid #17a2b8;">';
        echo '<h2 style="margin-top: 0; color: #17a2b8;">システム情報</h2>';
        echo '<p><strong>DOCUMENT_ROOT:</strong> <code>' . htmlspecialchars($_SERVER['DOCUMENT_ROOT'] ?? '不明') . '</code></p>';
        echo '<p><strong>PHP error_log設定:</strong> <code>' . htmlspecialchars(ini_get('error_log') ?: '未設定') . '</code></p>';
        echo '<p><strong>log_errors:</strong> ' . (ini_get('log_errors') ? '<span class="success">有効</span>' : '<span class="error">無効</span>') . '</p>';
        if (isset($_SERVER['HOME'])) {
            echo '<p><strong>HOME:</strong> <code>' . htmlspecialchars($_SERVER['HOME']) . '</code></p>';
        }
        echo '</div>';
        
        echo '<div class="search-box">';
        echo '<form method="GET">';
        echo '<label for="search">ログ内を検索: </label>';
        echo '<input type="text" id="search" name="search" value="' . htmlspecialchars($search_term) . '" placeholder="Mail Send Attempt, Contact form, など">';
        echo '<button type="submit">検索</button>';
        echo '</form>';
        echo '</div>';
        
        // ログファイルを検索
        $log_files = searchLogFiles();
        $found_logs = false;
        
        if (empty($log_files)) {
            // ログファイルが見つからない場合
            echo '<div class="warning">';
            echo '<h3>ログファイルが見つかりませんでした</h3>';
            echo '<p>XServerでは、エラーログが有効になっていないか、異なる場所に保存されている可能性があります。</p>';
            
            // 試したパスを表示
            $info = findLogPaths();
            echo '<h4>検索したパス:</h4>';
            echo '<ul>';
            foreach ($info['dirs'] as $dir) {
                $exists = is_dir($dir);
                $readable = $exists && is_readable($dir);
                echo '<li><code>' . htmlspecialchars($dir) . '</code> - ';
                if ($exists) {
                    echo '<span class="success">ディレクトリ存在</span>';
                    if ($readable) {
                        // ディレクトリ内のファイルを一覧表示
                        $files = @scandir($dir);
                        if ($files !== false) {
                            $file_count = count(array_filter($files, function($f) use ($dir) {
                                return $f !== '.' && $f !== '..' && is_file($dir . '/' . $f);
                            }));
                            echo ' (' . $file_count . ' ファイル)';
                            if ($file_count > 0) {
                                echo '<ul style="margin-top: 5px;">';
                                foreach ($files as $file) {
                                    if ($file === '.' || $file === '..') continue;
                                    $file_path = $dir . '/' . $file;
                                    if (is_file($file_path)) {
                                        $size = filesize($file_path);
                                        echo '<li><code>' . htmlspecialchars($file) . '</code> (' . number_format($size) . ' bytes)</li>';
                                    }
                                }
                                echo '</ul>';
                            }
                        }
                    } else {
                        echo ' <span class="error">読み取り不可</span>';
                    }
                } else {
                    echo '<span class="error">存在しない</span>';
                }
                echo '</li>';
            }
            echo '</ul>';
            
            // 見つかったディレクトリがある場合の推奨事項
            $found_dirs = array_filter($info['dirs'], function($dir) {
                return is_dir($dir) && is_readable($dir);
            });
            if (!empty($found_dirs)) {
                echo '<div style="background: #d1ecf1; padding: 15px; border-left: 4px solid #17a2b8; margin-top: 15px;">';
                echo '<h4>💡 推奨事項</h4>';
                echo '<p>ディレクトリが見つかりましたが、ログファイルが検出されませんでした。</p>';
                echo '<p>上記のファイル一覧を確認して、ログファイルがある場合は、ファイルマネージャーから直接確認してください。</p>';
                echo '<p>または、<a href="view_contact_log.php" style="color: #007bff;">カスタムログファイル</a>を確認してください（お問い合わせフォームの送信履歴）。</p>';
                echo '</div>';
            }
            
            echo '<h4>対処方法:</h4>';
            echo '<ol>';
            echo '<li><strong>ファイルマネージャーから確認</strong><br>';
            echo 'XServerパネルトップ → 「ファイルマネージャ」→ ログディレクトリを探す<br>';
            echo '一般的な場所: <code>/home/[サーバーID]/log/</code> または <code>/home/[サーバーID]/logs/</code></li>';
            echo '<li><strong>PHPのエラーログを有効にする</strong><br>';
            echo '<code>contact.php</code> で既に <code>ini_set(\'log_errors\', 1);</code> を設定していますが、<br>';
            echo 'サーバーレベルでエラーログが有効になっているか確認してください</li>';
            echo '<li><strong>実際のログの場所を確認</strong><br>';
            echo 'XServerサーバーパネル → 「PHP」→ 「PHP設定」でエラーログの設定を確認</li>';
            echo '<li><strong>contact.php で直接ログを確認</strong><br>';
            echo '<code>contact.php</code> の <code>error_log()</code> で記録されたログは、<br>';
            echo 'PHPの設定に応じて異なる場所に保存されます。上記の「PHP error_log設定」を確認してください</li>';
            echo '</ol>';
            echo '</div>';
        } else {
            // 見つかったログファイルを表示
            foreach ($log_files as $full_path) {
                $found_logs = true;
                $log_name = basename($full_path);
                
                echo '<div class="log-file">';
                echo '<h2>' . htmlspecialchars($log_name) . '</h2>';
                echo '<p class="info"><strong>パス:</strong> <code>' . htmlspecialchars($full_path) . '</code></p>';
                
                $content = @file_get_contents($full_path);
                
                if ($content === false) {
                    echo '<p class="error">ログファイルの読み込みに失敗しました。権限を確認してください。</p>';
                } else {
                    // ファイルサイズを表示
                    $file_size = filesize($full_path);
                    echo '<p class="info"><strong>ファイルサイズ:</strong> ' . number_format($file_size) . ' bytes</p>';
                    
                    // 最後の2000行を取得（大きなログファイルに対応）
                    $lines = explode("\n", $content);
                    $total_lines = count($lines);
                    if ($total_lines > 2000) {
                        echo '<p class="warning">ファイルが大きいため、最後の2000行のみ表示します（全' . number_format($total_lines) . '行）</p>';
                        $recent_lines = array_slice($lines, -2000);
                    } else {
                        $recent_lines = $lines;
                    }
                    $content = implode("\n", $recent_lines);
                    
                    // 検索語がある場合、該当行のみ表示
                    if (!empty($search_term)) {
                        $lines_array = explode("\n", $content);
                        $matched_lines = [];
                        $match_count = 0;
                        foreach ($lines_array as $line) {
                            if (stripos($line, $search_term) !== false) {
                                $matched_lines[] = '<span style="background: yellow; color: black;">' . htmlspecialchars($line) . '</span>';
                                $match_count++;
                            }
                        }
                        if ($match_count > 0) {
                            echo '<p class="success">検索結果: ' . $match_count . ' 件見つかりました</p>';
                            $content = implode("\n", $matched_lines);
                        } else {
                            echo '<p class="warning">検索結果が見つかりませんでした</p>';
                            $content = '';
                        }
                    } else {
                        $content = htmlspecialchars($content);
                    }
                    
                    if (!empty($content)) {
                        echo '<div class="log-content">';
                        echo '<pre>' . nl2br($content) . '</pre>';
                        echo '</div>';
                    }
                }
                
                echo '</div>';
            }
        }
        ?>
        
        <div style="margin-top: 40px; padding: 20px; background: #d1ecf1; border-left: 4px solid #17a2b8;">
            <h3 style="margin-top: 0;">💡 ヒント</h3>
            <p><strong>「Mail Send Attempt」で検索</strong>すると、お問い合わせフォームからのメール送信時のログを見つけられます。</p>
            <p><strong>「Contact form submission」で検索</strong>すると、フォーム送信の詳細を確認できます。</p>
            <p><strong>ログが見つからない場合:</strong> <a href="view_contact_log.php" style="color: #007bff; font-weight: bold;">カスタムログファイル（contact_log.txt）</a>を確認してください。こちらは確実に記録されます。</p>
        </div>
        
        <div style="margin-top: 20px; padding: 20px; background: #fff3cd; border-left: 4px solid #ffc107;">
            <h3 style="margin-top: 0;">📝 次のステップ</h3>
            <p>XServerでは、PHPのエラーログが有効になっていない場合があります。以下の方法で確認できます：</p>
            <ol>
                <li><strong>カスタムログを確認（推奨）</strong><br>
                    <a href="view_contact_log.php" style="color: #007bff;">view_contact_log.php</a> でお問い合わせフォームの送信履歴を確認できます。
                    お問い合わせフォームから一度送信すると、このログが作成されます。</li>
                <li><strong>ファイルマネージャーで確認</strong><br>
                    XServerパネル → 「ファイルマネージャ」→ <code>/home/xs797253/sakurai-tekko.tech/log/</code> を開いて、
                    実際に存在するファイルを確認してください。</li>
                <li><strong>お問い合わせフォームをテスト</strong><br>
                    実際にお問い合わせフォームから送信して、メールが届くか確認してください。
                    カスタムログに送信履歴が記録されます。</li>
            </ol>
        </div>
    </div>
</body>
</html>




