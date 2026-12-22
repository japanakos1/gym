<?php
require_once __DIR__.'/../service/db.php'; require_admin(); install(); check_csrf(); $msg='';
if($_SERVER['REQUEST_METHOD']==='POST'){
  if(isset($_POST['delete'])){db()->prepare("DELETE FROM businesses WHERE id=?")->execute([(int)$_POST['delete']]);$msg='Διαγράφηκε.';}
  else{$n=trim($_POST['name']??'');$u=trim($_POST['username']??'');$p=$_POST['password']??'';
    if($n===''||$u===''||strlen($p)<10)$msg='Συμπλήρωσε όλα τα πεδία (κωδικός 10+ χαρακτήρες).';
    else try{db()->prepare("INSERT INTO businesses(name,username,password_hash) VALUES(?,?,?)")->execute([$n,$u,password_hash($p,PASSWORD_DEFAULT)]);$msg='Ο λογαριασμός δημιουργήθηκε.';}catch(PDOException $e){$msg='Το username υπάρχει ήδη.';}}
}
$pageTitle='Συνεργεία'; require __DIR__.'/../includes/header.php';?>
<main class="admin-wrap wide"><h1>Λογαριασμοί επιχειρήσεων</h1><?php if($msg):?><div class="notice success"><?=h($msg)?></div><?php endif;?>
<form method="post"><?=token()?><div class="field"><label>Επωνυμία</label><input name="name" required></div><div class="field"><label>Username</label><input name="username" required></div><div class="field"><label>Κωδικός (10+)</label><input name="password" type="password" minlength="10" required></div><button class="primary-btn">Δημιουργία</button></form>
<?php foreach(db()->query("SELECT id,name,username FROM businesses ORDER BY name") as $b):?><form method="post" onsubmit="return confirm('Διαγραφή λογαριασμού και όλων των πελατών του;')"><?=token()?><p><?=h($b['name'])?> (<?=h($b['username'])?>) <button class="small-btn" name="delete" value="<?=$b['id']?>">Διαγραφή</button></p></form><?php endforeach;?>
</main><?php require __DIR__.'/../includes/footer.php';?>
