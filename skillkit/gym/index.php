<?php
require_once __DIR__.'/db.php'; check_csrf(); $error='';
$post=$_SERVER['REQUEST_METHOD']==='POST';
if($post&&isset($_POST['logout'])){unset($_SESSION['member']);header('Location: index.php');exit;}
if($post&&isset($_POST['login'])){
  $q=db()->prepare("SELECT * FROM members WHERE username=?");$q->execute([trim($_POST['username']??'')]);$u=$q->fetch();
  if($u&&password_verify($_POST['password']??'',$u['password_hash'])){session_regenerate_id(true);$_SESSION['member']=$u['id'];header('Location: index.php');exit;}
  sleep(1);$error='Λάθος στοιχεία σύνδεσης.';
}
$m=gym_active_member();
$expired=false;
if(!$m&&!empty($_SESSION['member'])){
  $q=db()->prepare("SELECT id FROM members WHERE id=?");$q->execute([$_SESSION['member']]);
  $expired=(bool)$q->fetch();
}
$pageTitle='Γυμναστήριο PRO';require __DIR__.'/../includes/header.php';?>
<link rel="stylesheet" href="<?=BASE_URL?>/gym/app.css">
<main class="gym-wrap">
<?php if($m):?>
  <div class="gym-top"><h1>Γυμναστήριο PRO</h1>
    <form method="post"><?=token()?><button class="ghost" name="logout" value="1">Αποσύνδεση</button></form></div>
  <p class="muted small">Συνδρομή έως <?=date('d/m/Y',strtotime($m['paid_until']))?> · <span id="gymStatus"></span></p>
  <div id="app" class="gym-app"><p class="muted">Φόρτωση…</p></div>
  <div id="scan" class="scan" hidden>
    <video id="scanVideo" playsinline muted></video>
    <p id="scanMsg"></p>
    <button class="ghost" data-act="scanStop">Κλείσιμο</button>
  </div>
  <script>window.GYM={api:'<?=BASE_URL?>/gym/api.php',csrf:'<?=h(csrf())?>'};</script>
  <script src="<?=BASE_URL?>/gym/exercises.js"></script>
  <script src="<?=BASE_URL?>/gym/app.js"></script>
<?php else:?>
  <div class="admin-card">
    <h1>Γυμναστήριο PRO</h1>
    <p>Μέτρηση θερμίδων και θρεπτικών συστατικών, στόχοι πρωτεΐνης, προγραμματισμός προπονήσεων και σύγκριση με προηγούμενες μέρες. Με συνδρομή.</p>
    <?php if($expired):?>
      <div class="notice error">Η συνδρομή έληξε. Επικοινώνησε μαζί μας για ανανέωση.</div>
      <form method="post"><?=token()?><button class="small-btn" name="logout" value="1">Αποσύνδεση</button></form>
    <?php else:?>
      <?php if($error):?><div class="notice error"><?=h($error)?></div><?php endif;?>
      <form method="post"><?=token()?>
        <div class="field"><label>Username</label><input name="username" required></div>
        <div class="field"><label>Password</label><input type="password" name="password" required></div>
        <button class="primary-btn" name="login" value="1">Σύνδεση</button>
      </form>
      <p>Για συνδρομή επικοινώνησε μαζί μας.</p>
    <?php endif;?>
  </div>
<?php endif;?>
</main>
<?php require __DIR__.'/../includes/footer.php';
