<?php

function orders_upload_dir(): string
{
    return contact_private_root() . '/data/uploads/orders';
}

function orders_ensure_upload_root(): void
{
    $dir = orders_upload_dir();
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
}

/**
 * @return list<array{tmp_name:string,stored_name:string,original_name:string,mime:string,size:int}>
 */
function orders_normalize_uploads(int $maxFiles, int $maxFileBytes): array
{
    orders_ensure_upload_root();
    $allowed = ['jpg', 'jpeg', 'png', 'pdf'];
    $out = [];

    if (empty($_FILES['files'])) {
        return [];
    }

    $files = $_FILES['files'];
    $names = $files['name'] ?? [];
    if (!is_array($names)) {
        $names = [$names];
        $files = [
            'name' => [$names[0]],
            'type' => [$files['type']],
            'tmp_name' => [$files['tmp_name']],
            'error' => [$files['error']],
            'size' => [$files['size']],
        ];
    }

    $count = count($files['name']);
    if ($count > $maxFiles) {
        throw new InvalidArgumentException('too_many_files');
    }

    for ($i = 0; $i < $count; $i++) {
        if (($files['error'][$i] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if (($files['error'][$i] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
            throw new InvalidArgumentException('upload_error');
        }
        $size = (int) ($files['size'][$i] ?? 0);
        if ($size <= 0 || $size > $maxFileBytes) {
            throw new InvalidArgumentException('file_too_large');
        }
        $orig = (string) ($files['name'][$i] ?? 'file');
        $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
        if (!in_array($ext, $allowed, true)) {
            throw new InvalidArgumentException('file_type');
        }
        $tmp = (string) ($files['tmp_name'][$i] ?? '');
        if (!is_uploaded_file($tmp)) {
            throw new InvalidArgumentException('upload_invalid');
        }
        $mime = mime_content_type($tmp) ?: (string) ($files['type'][$i] ?? 'application/octet-stream');
        $allowedMimes = [
            'jpg' => ['image/jpeg'],
            'jpeg' => ['image/jpeg'],
            'png' => ['image/png'],
            'pdf' => ['application/pdf'],
        ];
        if (!in_array($mime, $allowedMimes[$ext] ?? [], true)) {
            throw new InvalidArgumentException('file_type');
        }
        $stored = bin2hex(random_bytes(16)) . '.' . $ext;
        $out[] = [
            'tmp_name' => $tmp,
            'stored_name' => $stored,
            'original_name' => basename($orig),
            'mime' => $mime,
            'size' => $size,
        ];
    }

    return $out;
}

function orders_move_uploads_for_order(int $orderId, array $uploads): void
{
    $dir = orders_upload_dir() . '/' . $orderId;
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    foreach ($uploads as $u) {
        $dest = $dir . '/' . $u['stored_name'];
        if (!move_uploaded_file($u['tmp_name'], $dest)) {
            throw new RuntimeException('upload_save_failed');
        }
        @chmod($dest, 0600);
    }
}