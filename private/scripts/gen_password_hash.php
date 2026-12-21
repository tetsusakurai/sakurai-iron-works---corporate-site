<?php
/**
 * 一時利用: php private/scripts/gen_password_hash.php 'YourPassword'
 * 出力された hash を private/config.php の admin.password_hash に設定し、
 * 本スクリプトはサーバー・リポジトリから削除すること。
 */
if (php_sapi_name() !== 'cli') {
    fwrite(STDERR, "CLI only\n");
    exit(1);
}
$pw = $argv[1] ?? '';
if ($pw === '') {
    fwrite(STDERR, "Usage: php private/scripts/gen_password_hash.php 'password'\n");
    exit(1);
}
echo password_hash($pw, PASSWORD_DEFAULT), PHP_EOL;