<?php
require_once __DIR__.'/../includes/functions.php';
function install(): void {
  db()->exec("CREATE TABLE IF NOT EXISTS businesses(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, username VARCHAR(80) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  db()->exec("CREATE TABLE IF NOT EXISTS vehicles(id INT AUTO_INCREMENT PRIMARY KEY, business_id INT NOT NULL, customer VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, plate VARCHAR(20) NOT NULL, last_service DATE NULL, months INT NOT NULL DEFAULT 12, kteo DATE NULL, consent TINYINT(1) NOT NULL DEFAULT 0, notified DATE NULL, INDEX(business_id), FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function csrf(): string { return $_SESSION['csrf'] ??= bin2hex(random_bytes(16)); }
function token(): string { return '<input type="hidden" name="csrf" value="'.csrf().'">'; }
function check_csrf(): void { if($_SERVER['REQUEST_METHOD']==='POST' && !hash_equals(csrf(),(string)($_POST['csrf']??''))){http_response_code(403);exit('Invalid request');} }
