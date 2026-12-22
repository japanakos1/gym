<?php
require_once __DIR__.'/../includes/functions.php';
if(admin_logged_in()){header('Location: index.php');exit;}
$error='';
if($_SERVER['REQUEST_METHOD']==='POST'){
  $q=db()->prepare("SELECT * FROM admin_users WHERE username=?");$q->execute([trim($_POST['username']??'')]);$u=$q->fetch();
  if($u && password_verify($_POST['password']??'',$u['password_hash'])){session_regenerate_id(true);$_SESSION['admin_id']=$u['id'];$_SESSION['admin_username']=$u['username'];header('Location: index.php');exit;}
  $error=tr('Λάθος στοιχεία σύνδεσης.','Invalid login details.');
}
$pageTitle='Admin login';require __DIR__.'/../includes/header.php';?>
<main class="admin-wrap"><div class="admin-card"><span class="section-kicker">SKILLKIT ADMIN</span><h1><?=tr('Σύνδεση διαχειριστή','Admin login')?></h1><?php if($error):?><div class="notice error"><?=h($error)?></div><?php endif;?><form method="post"><div class="field"><label>Username</label><input name="username" required autocomplete="username"></div><div class="field"><label>Password</label><input type="password" name="password" required autocomplete="current-password"></div><button class="primary-btn" type="submit"><?=tr('Σύνδεση','Sign in')?></button></form></div></main><?php require __DIR__.'/../includes/footer.php';?>