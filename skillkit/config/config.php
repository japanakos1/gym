<?php
declare(strict_types=1);
define('DB_HOST', 'localhost');
define('DB_NAME', 'skillkit');
define('DB_USER', 'root');
define('DB_PASS', '');
define('APP_NAME', 'SKILLKIT');
define('BASE_URL', '/skillkit');
function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $pdo = new PDO(
        'mysql:host='.DB_HOST.';dbname='.DB_NAME.';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]
    );
    return $pdo;
}
if (session_status() !== PHP_SESSION_ACTIVE) session_start();
