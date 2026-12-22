<?php
require_once __DIR__.'/../config/config.php';
function h($value): string { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); }
function lang(): string {
    if (isset($_GET['lang']) && in_array($_GET['lang'], ['el','en'], true)) $_SESSION['lang']=$_GET['lang'];
    return $_SESSION['lang'] ?? 'el';
}
function tr(string $el, string $en): string { return lang()==='el' ? $el : $en; }
function admin_logged_in(): bool { return !empty($_SESSION['admin_id']); }
function require_admin(): void { if (!admin_logged_in()) { header('Location: login.php'); exit; } }
function tool_by_slug(string $slug): ?array {
    $q=db()->prepare("SELECT t.*, c.name_el AS category_el, c.name_en AS category_en FROM tools t LEFT JOIN categories c ON c.id=t.category_id WHERE t.slug=? AND t.is_active=1 LIMIT 1");
    $q->execute([$slug]); $r=$q->fetch(); return $r ?: null;
}
