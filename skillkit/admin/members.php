<?php
require_once __DIR__.'/../includes/functions.php'; require_admin();
require_once __DIR__.'/../pro/db.php'; check_csrf(); $msg='';
if($_SERVER['REQUEST_METHOD']==='POST'){
  if(isset($_POST['delete']))db()->prepare("DELETE FROM members WHERE id=?")->execute([(int)$_POST['delete']]);
  elseif(isset($_POST['extend']))db()->prepare("UPDATE members SET paid_until=DATE_ADD(GREATEST(paid_until,CURDATE()),INTERVAL 1 MONTH) WHERE id=?")->execute([(int)$_POST['extend']]);
  else{$u=trim($_POST['username']??'');$p=$_POST['password']??'';
    if($u===''||strlen($p)<10)$msg='Username και κωδικός 10+ χαρακτήρων.';
    else try{db()->prepare("INSERT INTO members(username,password_hash,paid_until) VALUES(?,?,DATE_ADD(CURDATE(),INTERVAL 1 MONTH))")->execute([$u,password_hash($p,PASSWORD_DEFAULT)]);$msg='Δημιουργήθηκε (1 μήνας).';}catch(PDOException $e){$msg='Το username υπάρχει ήδη.';}}
}
$pageTitle='Συνδρομητές';require __DIR__.'/../includes/header.php';?>
<main class="admin-wrap wide"><h1>Συνδρομητές PRO</h1><p><?=h($msg)?></p>
<form method="post"><?=token()?><div class="field"><label>Username</label><input name="username" required></div><div class="field"><label>Κωδικός (10+)</label><input type="password" name="password" minlength="10" required></div><button class="primary-btn">Δημιουργία</button></form>
<?php foreach(db()->query("SELECT * FROM members ORDER BY username") as $m):?><form method="post"><?=token()?><p><?=h($m['username'])?> · έως <?=h($m['paid_until'])?> <button class="small-btn" name="extend" value="<?=$m['id']?>">+1 μήνας</button> <button class="small-btn" onclick="return confirm('Διαγράφονται και όλοι οι πελάτες του. Σίγουρα;')" name="delete" value="<?=$m['id']?>">Διαγραφή</button></p></form><?php endforeach;?>
</main><?php require __DIR__.'/../includes/footer.php';
