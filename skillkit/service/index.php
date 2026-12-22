<?php
require_once __DIR__.'/db.php'; install(); check_csrf(); $error='';
$post=$_SERVER['REQUEST_METHOD']==='POST';
if($post && isset($_POST['logout'])){unset($_SESSION['biz']);header('Location: index.php');exit;}
if($post && isset($_POST['login'])){
  $q=db()->prepare("SELECT * FROM businesses WHERE username=?");$q->execute([trim($_POST['username']??'')]);$u=$q->fetch();
  if($u && password_verify($_POST['password']??'',$u['password_hash'])){session_regenerate_id(true);$_SESSION['biz']=$u['id'];header('Location: index.php');exit;}
  sleep(1);$error='Λάθος στοιχεία σύνδεσης.';
}
$q=db()->prepare("SELECT * FROM businesses WHERE id=?");$q->execute([$_SESSION['biz']??0]);$biz=$q->fetch();
if($biz && $post){
  $bid=$biz['id'];$id=(int)($_POST['id']??0);
  $date=fn($k)=>preg_match('/^\d{4}-\d\d-\d\d$/',$_POST[$k]??'')?$_POST[$k]:null;
  if(isset($_POST['delete']))db()->prepare("DELETE FROM vehicles WHERE id=? AND business_id=?")->execute([$id,$bid]);
  elseif(isset($_POST['done']))db()->prepare("UPDATE vehicles SET last_service=CURDATE(),notified=NULL WHERE id=? AND business_id=?")->execute([$id,$bid]);
  elseif(isset($_POST['notified']))db()->prepare("UPDATE vehicles SET notified=CURDATE() WHERE id=? AND business_id=?")->execute([$id,$bid]);
  elseif(isset($_POST['save'])){
    $phone=preg_replace('/\D/','',$_POST['phone']??'');$phone=preg_replace('/^00/','',$phone);if(preg_match('/^69\d{8}$/',$phone))$phone='30'.$phone;
    $v=[trim($_POST['customer']??''),$phone,mb_strtoupper(trim($_POST['plate']??'')),$date('last_service'),max(1,min(60,(int)($_POST['months']??12))),$date('kteo'),isset($_POST['consent'])?1:0];
    if($v[0]===''||strlen($phone)<10||$v[2]==='')$_SESSION['flash']='Συμπλήρωσε όνομα, κινητό και πινακίδα.';
    elseif($id)db()->prepare("UPDATE vehicles SET customer=?,phone=?,plate=?,last_service=?,months=?,kteo=?,consent=?,notified=NULL WHERE id=? AND business_id=?")->execute([...$v,$id,$bid]);
    else db()->prepare("INSERT INTO vehicles(customer,phone,plate,last_service,months,kteo,consent,business_id) VALUES(?,?,?,?,?,?,?,?)")->execute([...$v,$bid]);
  }
  header('Location: index.php'.(isset($_GET['all'])?'?all=1':''));exit;
}
$pageTitle='Υπενθυμίσεις service';require __DIR__.'/../includes/header.php';
if(!$biz):?>
<main class="admin-wrap"><div class="admin-card"><h1>Σύνδεση συνεργείου</h1><?php if($error):?><div class="notice error"><?=h($error)?></div><?php endif;?><form method="post"><?=token()?><div class="field"><label>Username</label><input name="username" required></div><div class="field"><label>Password</label><input type="password" name="password" required></div><button class="primary-btn" name="login" value="1">Σύνδεση</button></form></div></main>
<?php else:
$q=db()->prepare("SELECT *, DATE_ADD(last_service, INTERVAL months MONTH) AS next_service FROM vehicles WHERE business_id=? ORDER BY customer");$q->execute([$biz['id']]);$rows=$q->fetchAll();
$limit=date('Y-m-d',strtotime('+30 days'));$d=fn($x)=>$x?date('d/m/Y',strtotime($x)):'—';
$isDue=fn($r)=>($r['next_service']&&$r['next_service']<=$limit)||($r['kteo']&&$r['kteo']<=$limit);
$due=array_filter($rows,$isDue);$all=isset($_GET['all']);$edit=null;foreach($rows as $r)if($r['id']==($_GET['edit']??0))$edit=$r;$e=fn($k,$def='')=>h($edit[$k]??$def);?>
<main class="admin-wrap wide"><h1><?=h($biz['name'])?></h1><p><a href="index.php">Προς ειδοποίηση (<?=count($due)?>)</a> · <a href="?all=1">Όλα τα οχήματα (<?=count($rows)?>)</a></p>
<?php if(!empty($_SESSION['flash'])):?><div class="notice error"><?=h($_SESSION['flash'])?></div><?php unset($_SESSION['flash']);endif;?>
<div class="admin-panel"><h2><?=$edit?'Επεξεργασία':'Νέο όχημα'?></h2><form method="post" action="index.php"><?=token()?><input type="hidden" name="id" value="<?=$e('id')?>">
<div class="field"><label>Πελάτης</label><input name="customer" required value="<?=$e('customer')?>"></div><div class="field"><label>Κινητό</label><input name="phone" type="tel" required value="<?=$e('phone')?>"></div><div class="field"><label>Πινακίδα</label><input name="plate" required value="<?=$e('plate')?>"></div>
<div class="field"><label>Τελευταίο service</label><input name="last_service" type="date" value="<?=$e('last_service')?>"></div><div class="field"><label>Service κάθε (μήνες)</label><input name="months" type="number" min="1" max="60" value="<?=$e('months',12)?>"></div><div class="field"><label>Λήξη ΚΤΕΟ</label><input name="kteo" type="date" value="<?=$e('kteo')?>"></div>
<p><label><input type="checkbox" name="consent" <?=!empty($edit['consent'])?'checked':''?>> Ο πελάτης συμφώνησε να λαμβάνει υπενθυμίσεις</label></p><button class="primary-btn" name="save" value="1">Αποθήκευση</button></form></div>
<?php $list=$all?$rows:$due; if(!$list):?><p>Δεν υπάρχουν οχήματα εδώ.</p><?php endif; foreach($list as $r):
  $parts=[];if($r['next_service']&&$r['next_service']<=$limit)$parts[]='service (από '.$d($r['next_service']).')';if($r['kteo']&&$r['kteo']<=$limit)$parts[]='ΚΤΕΟ (λήξη '.$d($r['kteo']).')';
  $msg='Γεια σας! Υπενθύμιση για το όχημα '.$r['plate'].': '.implode(' και ',$parts).'. '.$biz['name'].'. Αν δεν θέλετε άλλες υπενθυμίσεις, απαντήστε ΟΧΙ.';?>
<div class="admin-panel"><b><?=h($r['plate'])?> · <?=h($r['customer'])?></b><p>+<?=h($r['phone'])?><br>Επόμενο service: <?=$d($r['next_service'])?> · ΚΤΕΟ: <?=$d($r['kteo'])?><?php if($r['notified']):?><br>✓ Ειδοποιήθηκε <?=$d($r['notified'])?><?php endif;?></p>
<?php if($parts&&$r['consent']):?><p><a class="secondary-btn button-link" target="_blank" rel="noopener" href="https://wa.me/<?=h($r['phone'])?>?text=<?=rawurlencode($msg)?>">WhatsApp</a> <a class="secondary-btn button-link" href="viber://chat?number=%2B<?=h($r['phone'])?>" data-msg="<?=h($msg)?>" onclick="navigator.clipboard&&navigator.clipboard.writeText(this.dataset.msg)">Viber (αντιγράφει το μήνυμα)</a></p><?php elseif($parts):?><p>Χωρίς συγκατάθεση για μηνύματα.</p><?php endif;?>
<form method="post" action="index.php<?=$all?'?all=1':''?>"><?=token()?><input type="hidden" name="id" value="<?=$r['id']?>"><a class="small-btn" href="?edit=<?=$r['id']?>">Επεξεργασία</a> <button class="small-btn" name="notified" value="1">Το έστειλα</button> <button class="small-btn" name="done" value="1">Έγινε service σήμερα</button> <button class="small-btn" name="delete" value="1" onclick="return confirm('Οριστική διαγραφή;')">Διαγραφή</button></form></div>
<?php endforeach;?><form method="post"><?=token()?><button class="small-btn" name="logout" value="1">Αποσύνδεση</button></form></main>
<?php endif; require __DIR__.'/../includes/footer.php';
