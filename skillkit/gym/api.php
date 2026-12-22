<?php
// Γυμναστήριο PRO: API αποθήκευσης. GET ?action=load, POST ?action=save (JSON σώμα).
require_once __DIR__.'/db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function gym_out(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

$m = gym_active_member();
if (!$m) gym_out(403, ['ok' => false, 'error' => 'forbidden']);
$mid = (int)$m['id'];
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$token = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');

if ($method === 'GET' && $action === 'load') {
    $q = db()->prepare("SELECT data FROM gym_state WHERE member_id=?");
    $q->execute([$mid]);
    $row = $q->fetch();
    $data = $row ? json_decode($row['data'], true) : null;
    gym_out(200, ['ok' => true, 'data' => is_array($data) ? $data : null]);
}

if ($method === 'POST' && $action === 'save') {
    if (!hash_equals(csrf(), $token)) gym_out(403, ['ok' => false, 'error' => 'csrf']);
    $max = 8000000; // 8 MB: αρκετό για πολλά χρόνια καταγραφής
    $raw = file_get_contents('php://input', false, null, 0, $max + 1);
    if ($raw === false || strlen($raw) > $max) gym_out(413, ['ok' => false, 'error' => 'too_large']);
    $data = json_decode($raw, true);
    if (!is_array($data)) gym_out(400, ['ok' => false, 'error' => 'bad_json']);
    // Ελάχιστος έλεγχος δομής: τα τμήματα πρέπει να είναι πίνακες ή αντικείμενα.
    foreach (['profile', 'weights', 'water', 'food', 'plan', 'workouts'] as $k) {
        if (isset($data[$k]) && !is_array($data[$k])) gym_out(400, ['ok' => false, 'error' => 'bad_shape']);
    }
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    $st = db()->prepare("INSERT INTO gym_state(member_id,data) VALUES(?,?) ON DUPLICATE KEY UPDATE data=VALUES(data)");
    $st->execute([$mid, $json]);
    gym_out(200, ['ok' => true]);
}

gym_out(400, ['ok' => false, 'error' => 'unknown_action']);
