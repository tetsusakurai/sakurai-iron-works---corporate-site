<?php

function contact_read_bytes(string $path, int $len): string
{
    $fh = fopen($path, 'rb');
    if ($fh === false) {
        return '';
    }
    $data = fread($fh, $len);
    fclose($fh);
    return is_string($data) ? $data : '';
}

function contact_has_executable_header(string $bytes): bool
{
    if ($bytes === '') {
        return false;
    }
    if (strncmp($bytes, "MZ", 2) === 0) {
        return true;
    }
    if (strncmp($bytes, "\x7FELF", 4) === 0) {
        return true;
    }
    if (strncmp($bytes, "#!", 2) === 0) {
        return true;
    }
    if (stripos($bytes, "<?php") !== false || stripos($bytes, "<script") !== false) {
        return true;
    }
    if (stripos($bytes, "<html") !== false && strlen($bytes) < 512) {
        return true;
    }
    return false;
}

function contact_sanitize_filename(string $name): string
{
    $name = str_replace(["\0", "\r", "\n", "/", "\\", "\u{202E}"], '', $name); // phpcs:ignore
    $name = basename($name);
    $name = preg_replace('/[\x{2028}\x{2029}]/u', '', $name) ?? $name;
    $name = rtrim($name, ". \t");
    if ($name === '' || $name[0] === '.') {
        return '';
    }
    return $name;
}

function contact_validate_filename_extensions(string $safeName): ?string
{
    $lower = mb_strtolower($safeName);
    $parts = explode('.', $lower);
    if (count($parts) < 2) {
        return null;
    }
    $ext = array_pop($parts);
    if (!in_array($ext, CONTACT_ALLOWED_EXTENSIONS, true)) {
        return null;
    }
    foreach ($parts as $segment) {
        if (in_array($segment, CONTACT_DANGEROUS_EXTENSIONS, true)) {
            return null;
        }
    }
    return $ext;
}

function contact_finfo_mime(string $path): string
{
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($path);
    return is_string($mime) ? $mime : 'application/octet-stream';
}

function contact_validate_pdf(string $path): bool
{
    return strncmp(contact_read_bytes($path, 5), '%PDF-', 5) === 0;
}

function contact_validate_jpeg(string $path): bool
{
    $b = contact_read_bytes($path, 3);
    return strlen($b) === 3 && $b[0] === "\xFF" && $b[1] === "\xD8" && $b[2] === "\xFF";
}

function contact_validate_png(string $path): bool
{
    return strncmp(contact_read_bytes($path, 8), "\x89PNG\r\n\x1a\n", 8) === 0;
}

function contact_validate_pk_zip(string $path): bool
{
    return strncmp(contact_read_bytes($path, 2), "PK", 2) === 0;
}

function contact_validate_office_open_xml(string $path, string $kind): bool
{
    if (!contact_validate_pk_zip($path)) {
        return false;
    }
    if (!class_exists('ZipArchive')) {
        return true;
    }
    $zip = new ZipArchive();
    if ($zip->open($path) !== true) {
        return false;
    }
  $hasContentTypes = false;
    $hasOffice = false;
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $stat = $zip->statIndex($i);
        if (!$stat) {
            continue;
        }
        $entry = $stat['name'];
        if ($entry === '[Content_Types].xml') {
            $hasContentTypes = true;
        }
        if ($kind === 'docx' && str_starts_with($entry, 'word/')) {
            $hasOffice = true;
        }
        if ($kind === 'xlsx' && str_starts_with($entry, 'xl/')) {
            $hasOffice = true;
        }
    }
    $zip->close();
    return $hasContentTypes && $hasOffice;
}

function contact_inspect_zip_entries(string $path, bool $genericZip): void
{
    if (!class_exists('ZipArchive')) {
        return;
    }
    $zip = new ZipArchive();
    if ($zip->open($path) !== true) {
        contact_json_error(400, 'invalid_attachment', '添付ファイルを確認できませんでした。');
    }

    $totalUncompressed = 0;
    $compressedSize = max(1, filesize($path) ?: 1);

    if ($zip->numFiles > CONTACT_ZIP_MAX_ENTRIES) {
        $zip->close();
        contact_json_error(400, 'invalid_attachment', 'ZIPファイルの内容が多すぎます。');
    }

    for ($i = 0; $i < $zip->numFiles; $i++) {
        $stat = $zip->statIndex($i);
        if (!$stat) {
            continue;
        }
        if (($stat['encryption_method'] ?? 0) !== 0) {
            $zip->close();
            contact_json_error(400, 'invalid_attachment', '暗号化されたZIPは送信できません。');
        }
        $name = $stat['name'];
        if (str_contains($name, '../') || str_starts_with($name, '/') || str_contains($name, '\\')) {
            $zip->close();
            contact_json_error(400, 'invalid_attachment', 'ZIPのパスが不正です。');
        }
        $totalUncompressed += (int) ($stat['size'] ?? 0);
        if ($genericZip) {
            $base = contact_sanitize_filename(basename($name));
            $innerExt = contact_validate_filename_extensions($base);
            if ($base !== '' && $innerExt === null) {
                $zip->close();
                contact_json_error(400, 'invalid_attachment', 'ZIP内に許可されていないファイルが含まれています。');
            }
            if (preg_match('/\.zip$/i', $name)) {
                $zip->close();
                contact_json_error(400, 'invalid_attachment', '入れ子のZIPは送信できません。');
            }
        }
    }

    $zip->close();

    if ($totalUncompressed > CONTACT_ZIP_MAX_UNCOMPRESSED) {
        contact_json_error(400, 'invalid_attachment', 'ZIPファイルの展開サイズが大きすぎます。');
    }
    if ($totalUncompressed / $compressedSize > CONTACT_ZIP_MAX_RATIO) {
        contact_json_error(400, 'invalid_attachment', 'ZIPファイルの形式が不正です。');
    }
}

function contact_validate_dwg(string $path): bool
{
    $head = contact_read_bytes($path, 6);
    $prefixes = ['AC1015', 'AC1018', 'AC1021', 'AC1024', 'AC1027', 'AC1032'];
    foreach ($prefixes as $p) {
        if (str_starts_with($head, $p)) {
            return true;
        }
    }
    return false;
}

function contact_validate_dxf(string $path): bool
{
    $chunk = contact_read_bytes($path, 4096);
    if (contact_has_executable_header($chunk)) {
        return false;
    }
    return str_contains($chunk, 'SECTION') || str_contains($chunk, 'AutoCAD Binary DXF');
}

function contact_validate_step(string $path): bool
{
    return str_starts_with(contact_read_bytes($path, 12), 'ISO-10303-21');
}

function contact_validate_iges(string $path): bool
{
    $chunk = contact_read_bytes($path, 512);
    return !contact_has_executable_header($chunk);
}

function contact_validate_file_content(string $path, string $ext): bool
{
    $head = contact_read_bytes($path, 512);
    if (contact_has_executable_header($head)) {
        return false;
    }

    return match ($ext) {
        'pdf' => contact_validate_pdf($path),
        'jpg', 'jpeg' => contact_validate_jpeg($path),
        'png' => contact_validate_png($path),
        'docx' => contact_validate_office_open_xml($path, 'docx'),
        'xlsx' => contact_validate_office_open_xml($path, 'xlsx'),
        'zip' => contact_validate_pk_zip($path),
        'dwg' => contact_validate_dwg($path),
        'dxf' => contact_validate_dxf($path),
        'stp', 'step' => contact_validate_step($path),
        'igs', 'iges' => contact_validate_iges($path),
        default => false,
    };
}

function contact_mime_for_ext(string $ext): string
{
    return match ($ext) {
        'pdf' => 'application/pdf',
        'jpg', 'jpeg' => 'image/jpeg',
        'png' => 'image/png',
        'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'zip' => 'application/zip',
        'dwg' => 'application/acad',
        'dxf' => 'application/dxf',
        'stp', 'step' => 'model/step',
        'igs', 'iges' => 'model/iges',
        default => 'application/octet-stream',
    };
}

/**
 * @return list<array{tmp_name:string,safe_name:string,mime:string,size:int}>
 */
function contact_normalize_and_validate_files(): array
{
    if (!isset($_FILES['attachments'])) {
        return [];
    }

    $f = $_FILES['attachments'];
    $names = $f['name'] ?? null;
    if (!is_array($names)) {
        $names = [$names];
        $f['tmp_name'] = [$f['tmp_name'] ?? ''];
        $f['error'] = [$f['error'] ?? UPLOAD_ERR_NO_FILE];
        $f['size'] = [$f['size'] ?? 0];
    }

    $validated = [];
    $totalSize = 0;
    $countOk = 0;

    foreach ($names as $i => $originalName) {
        $error = (int) ($f['error'][$i] ?? UPLOAD_ERR_NO_FILE);
        $tmp = (string) ($f['tmp_name'][$i] ?? '');
        $size = (int) ($f['size'][$i] ?? 0);

        if ($error === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if ($error !== UPLOAD_ERR_OK) {
            contact_write_log('reject', 'payload_too_large', 0, 0, 'upload_err_' . $error);
            contact_json_error(413, 'payload_too_large', 'ファイルの合計サイズが大きすぎます（10MB以内）。');
        }
        if ($tmp === '' || !is_uploaded_file($tmp)) {
            contact_json_error(400, 'invalid_attachment', '添付ファイルのアップロードに失敗しました。');
        }
        if ($size <= 0) {
            contact_json_error(400, 'invalid_attachment', '空のファイルは送信できません。');
        }
        if ($size > CONTACT_MAX_FILE_BYTES) {
            contact_json_error(400, 'invalid_attachment', '1ファイルは10MB以内にしてください。');
        }

        $safeName = contact_sanitize_filename((string) $originalName);
        if ($safeName === '') {
            contact_json_error(400, 'invalid_attachment', 'ファイル名が無効です。');
        }

        $ext = contact_validate_filename_extensions($safeName);
        if ($ext === null) {
            contact_json_error(400, 'invalid_attachment', '許可されていないファイル形式です。');
        }

        if (!contact_validate_file_content($tmp, $ext)) {
            contact_json_error(400, 'invalid_attachment', 'ファイルの内容を確認できませんでした。');
        }

        if ($ext === 'zip') {
            contact_inspect_zip_entries($tmp, true);
        } elseif ($ext === 'docx' || $ext === 'xlsx') {
            contact_inspect_zip_entries($tmp, false);
        }

        $totalSize += $size;
        $countOk++;
        if ($countOk > CONTACT_MAX_FILES) {
            contact_json_error(400, 'invalid_attachment', '添付は最大5ファイルまでです。');
        }
        if ($totalSize > CONTACT_MAX_TOTAL_BYTES) {
            contact_json_error(400, 'invalid_attachment', '添付ファイルの合計は10MB以内にしてください。');
        }

        $validated[] = [
            'tmp_name' => $tmp,
            'safe_name' => $safeName,
            'mime' => contact_mime_for_ext($ext),
            'size' => $size,
        ];
    }

    return $validated;
}