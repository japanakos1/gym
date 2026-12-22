<?php
// Γυμναστήριο PRO: χρησιμοποιεί τον ίδιο πίνακα members με τα Λογιστικά PRO.
require_once __DIR__.'/../pro/db.php';
db()->exec("CREATE TABLE IF NOT EXISTS gym_state(member_id INT PRIMARY KEY, data LONGTEXT NOT NULL, updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

// Επιστρέφει το μέλος αν είναι συνδεδεμένο και με ενεργή συνδρομή, αλλιώς null.
function gym_active_member(): ?array {
    $q = db()->prepare("SELECT * FROM members WHERE id=?");
    $q->execute([$_SESSION['member'] ?? 0]);
    $m = $q->fetch();
    return ($m && $m['paid_until'] >= date('Y-m-d')) ? $m : null;
}
