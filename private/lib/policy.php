<?php

/** フロント ContactPage.tsx の定数と一致させること */
const CONTACT_MAX_FILES = 5;
const CONTACT_MAX_FILE_BYTES = 10 * 1024 * 1024;
const CONTACT_MAX_TOTAL_BYTES = 10 * 1024 * 1024;

const CONTACT_MAX_NAME_LEN = 100;
const CONTACT_MAX_COMPANY_LEN = 200;
const CONTACT_MAX_EMAIL_LEN = 254;
const CONTACT_MAX_MESSAGE_LEN = 5000;

const CONTACT_FORM_TIME_MIN_SEC = 1;
const CONTACT_FORM_TIME_MAX_SEC = 86400;

const CONTACT_RATE_LIMIT_WINDOW = 3600;
const CONTACT_RATE_LIMIT_MAX = 5;

const CONTACT_MAX_URLS = 3;

/** 日本語必須チェック（既定オフ） */
const CONTACT_REQUIRE_JAPANESE = false;

const CONTACT_ALLOWED_EXTENSIONS = [
    'pdf', 'dxf', 'dwg', 'stp', 'step', 'igs', 'iges',
    'jpg', 'jpeg', 'png', 'xlsx', 'docx', 'zip',
];

const CONTACT_DANGEROUS_EXTENSIONS = [
    'php', 'php3', 'php4', 'php5', 'php7', 'php8', 'phtml', 'phar',
    'cgi', 'pl', 'exe', 'dll', 'bat', 'cmd', 'com', 'scr', 'msi',
    'js', 'mjs', 'vbs', 'ps1', 'sh', 'html', 'htm', 'svg',
    'htaccess', 'ini', 'jar',
];

const CONTACT_ZIP_MAX_ENTRIES = 200;
const CONTACT_ZIP_MAX_UNCOMPRESSED = 100 * 1024 * 1024;
const CONTACT_ZIP_MAX_RATIO = 100;