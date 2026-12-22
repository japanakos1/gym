<?php
require_once __DIR__.'/db.php'; check_csrf(); $error='';
$post=$_SERVER['REQUEST_METHOD']==='POST';
if($post&&isset($_POST['logout'])){unset($_SESSION['member']);header('Location: index.php');exit;}
if($post&&isset($_POST['login'])){
  $q=db()->prepare("SELECT * FROM members WHERE username=?");$q->execute([trim($_POST['username']??'')]);$u=$q->fetch();
  if($u&&password_verify($_POST['password']??'',$u['password_hash'])){session_regenerate_id(true);$_SESSION['member']=$u['id'];header('Location: index.php');exit;}
  sleep(1);$error='Λάθος στοιχεία σύνδεσης.';
}
$q=db()->prepare("SELECT * FROM members WHERE id=?");$q->execute([$_SESSION['member']??0]);$m=$q->fetch();
$active=$m&&$m['paid_until']>=date('Y-m-d');
if($m){
  $mid=$m['id'];
  if(isset($_GET['export'])){
    header('Content-Type: text/csv; charset=utf-8');header('Content-Disposition: attachment; filename="pelates.csv"');
    $out=fopen('php://output','w');fwrite($out,"\xEF\xBB\xBF");fputcsv($out,['Πελάτης','ΑΦΜ','Τηλέφωνο','Email','Εργασία','Προθεσμία','Ολοκληρώθηκε'],';','"','');
    $q=db()->prepare("SELECT c.name,c.afm,c.phone,c.email,t.title,t.due,t.done FROM clients c LEFT JOIN tasks t ON t.client_id=c.id WHERE c.member_id=? ORDER BY c.name,t.due");$q->execute([$mid]);
    foreach($q as $r)fputcsv($out,array_map(fn($x)=>preg_match('/^[=+\-@]/',(string)$x)?"'".$x:$x,array_values($r)),';','"','');
    exit;
  }
  if($post&&$active){
    $p=fn($k)=>trim($_POST[$k]??'');$id=(int)($_POST['id']??0);
    $mine="client_id IN (SELECT id FROM clients WHERE member_id=?)";
    if(isset($_POST['add_client'])&&$p('name')!=='')db()->prepare("INSERT INTO clients(member_id,name,afm,phone,email) VALUES(?,?,?,?,?)")->execute([$mid,$p('name'),substr(preg_replace('/\D/','',$p('afm')),0,9),substr(preg_replace('/\D/','',$p('phone')),0,20),$p('email')]);
    elseif(isset($_POST['del_client']))db()->prepare("DELETE FROM clients WHERE id=? AND member_id=?")->execute([$id,$mid]);
    elseif(isset($_POST['add_task'])&&$p('title')!==''&&preg_match('/^\d{4}-\d\d-\d\d$/',$p('due')))db()->prepare("INSERT INTO tasks(client_id,title,due,every_months) SELECT id,?,?,? FROM clients WHERE id=? AND member_id=?")->execute([$p('title'),$p('due'),in_array((int)$p('every'),[1,3,12],true)?(int)$p('every'):0,(int)$p('client'),$mid]);
    elseif(isset($_POST['done_task']))db()->prepare("UPDATE tasks SET done=IF(every_months=0,1,0), due=DATE_ADD(due,INTERVAL every_months MONTH) WHERE id=? AND done=0 AND $mine")->execute([$id,$mid]);
    elseif(isset($_POST['del_task']))db()->prepare("DELETE FROM tasks WHERE id=? AND $mine")->execute([$id,$mid]);
    elseif(isset($_POST['new_password'])&&strlen($_POST['new_password'])>=10)db()->prepare("UPDATE members SET password_hash=? WHERE id=?")->execute([password_hash($_POST['new_password'],PASSWORD_DEFAULT),$mid]);
    header('Location: index.php'.(($_GET['tab']??'')==='clients'?'?tab=clients':''));exit;
  }
}
if($active&&(isset($_GET['app'])||isset($_GET['download']))){
  define('PRO_OK',true);
  if(isset($_GET['download']))header('Content-Disposition: attachment; filename="logistika-offline.html"');
  require __DIR__.'/app.php';exit;
}
$pageTitle='Λογιστικά PRO';require __DIR__.'/../includes/header.php';?>
<?php if($active):
$q=db()->prepare("SELECT * FROM clients WHERE member_id=? ORDER BY name");$q->execute([$m['id']]);$clients=$q->fetchAll();
$q=db()->prepare("SELECT t.*,c.name,c.phone,c.email FROM tasks t JOIN clients c ON c.id=t.client_id WHERE c.member_id=? AND t.done=0 ORDER BY t.due");$q->execute([$m['id']]);$tasks=$q->fetchAll();
$today=date('Y-m-d');$week=date('Y-m-d',strtotime('+7 days'));
$late=count(array_filter($tasks,fn($t)=>$t['due']<$today));$soon=count(array_filter($tasks,fn($t)=>$t['due']>=$today&&$t['due']<=$week));
$tab=($_GET['tab']??'')==='clients'?'clients':'tasks';?>
<main class="admin-wrap wide pro"><style>.pro .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px solid #e9edf5;padding:12px 0}.pro .row form{display:flex;gap:6px;flex-wrap:wrap;margin:0}.pro .late{color:#c62828;font-weight:700}</style>
<h1>Λογιστικά PRO</h1><p>Συνδρομή έως <?=date('d/m/Y',strtotime($m['paid_until']))?></p>
<div class="admin-stats"><div><b><?=count($clients)?></b><span>Πελάτες</span></div><div><b class="late"><?=$late?></b><span>Εκπρόθεσμα</span></div><div><b><?=$soon?></b><span>Στις επόμενες 7 ημέρες</span></div></div>
<p><a class="secondary-btn button-link" href="index.php">Προθεσμίες</a> <a class="secondary-btn button-link" href="?tab=clients">Πελάτες</a> <a class="secondary-btn button-link" href="?app=1">Υπολογιστές</a> <a class="secondary-btn button-link" href="?export=1">Εξαγωγή Excel (CSV)</a></p>
<?php if($tab==='clients'):?>
<div class="admin-panel"><h2>Νέος πελάτης</h2><form method="post"><?=token()?><div class="field"><label>Επωνυμία</label><input name="name" required maxlength="120"></div><div class="field"><label>ΑΦΜ</label><input name="afm" maxlength="9"></div><div class="field"><label>Κινητό με κωδικό χώρας</label><input name="phone" placeholder="3069..."></div><div class="field"><label>Email</label><input type="email" name="email"></div><button class="primary-btn" name="add_client" value="1">Προσθήκη</button></form></div>
<?php foreach($clients as $c):?><div class="row"><span><b><?=h($c['name'])?></b><br>ΑΦΜ <?=h($c['afm']?:'—')?> · <?=h($c['phone'])?> <?=h($c['email'])?></span><form method="post" action="?tab=clients" onsubmit="return confirm('Διαγραφή πελάτη και των προθεσμιών του;')"><?=token()?><input type="hidden" name="id" value="<?=$c['id']?>"><button class="small-btn" name="del_client" value="1">Διαγραφή</button></form></div><?php endforeach;?>
<?php else:?>
<div class="admin-panel"><h2>Νέα προθεσμία</h2><?php if(!$clients):?><p>Πρόσθεσε πρώτα έναν <a href="?tab=clients">πελάτη</a>.</p><?php else:?><form method="post"><?=token()?><div class="field"><label>Πελάτης</label><select name="client"><?php foreach($clients as $c):?><option value="<?=$c['id']?>"><?=h($c['name'])?></option><?php endforeach;?></select></div><div class="field"><label>Εργασία</label><input name="title" required maxlength="160" placeholder="π.χ. Δήλωση ΦΠΑ"></div><div class="field"><label>Προθεσμία</label><input type="date" name="due" required></div><div class="field"><label>Επανάληψη</label><select name="every"><option value="0">Όχι</option><option value="1">Κάθε μήνα</option><option value="3">Κάθε τρίμηνο</option><option value="12">Κάθε χρόνο</option></select></div><button class="primary-btn" name="add_task" value="1">Προσθήκη</button></form><?php endif;?></div>
<?php if(!$tasks):?><p>Δεν υπάρχουν εκκρεμότητες.</p><?php endif; foreach($tasks as $t):$d=date('d/m/Y',strtotime($t['due']));$txt="Καλησπέρα, υπενθύμιση: {$t['title']}, προθεσμία $d. Παρακαλούμε στείλτε μας τα απαραίτητα στοιχεία.";?>
<div class="row"><span><b><?=h($t['name'])?></b> · <?=h($t['title'])?><br><span class="<?=$t['due']<$today?'late':''?>"><?=$d?></span></span><form method="post"><?=token()?><input type="hidden" name="id" value="<?=$t['id']?>">
<?php if($t['phone']):?><a class="small-btn" target="_blank" rel="noopener" href="https://wa.me/<?=h($t['phone'])?>?text=<?=rawurlencode($txt)?>">WhatsApp</a><?php endif; if($t['email']):?><a class="small-btn" href="mailto:<?=h($t['email'])?>?subject=<?=rawurlencode($t['title'])?>&amp;body=<?=rawurlencode($txt)?>">Email</a><?php endif;?>
<button class="small-btn" name="done_task" value="1">Ολοκληρώθηκε</button><button class="small-btn" name="del_task" value="1" onclick="return confirm('Διαγραφή;')">Διαγραφή</button></form></div>
<?php endforeach; endif;?>
<details><summary>Αλλαγή κωδικού</summary><form method="post"><?=token()?><div class="field"><label>Νέος κωδικός (10+)</label><input type="password" name="new_password" minlength="10" required></div><button class="primary-btn">Αποθήκευση</button></form></details>
<form method="post"><?=token()?><button class="small-btn" name="logout" value="1">Αποσύνδεση</button></form></main>
<?php else:?>
<main class="admin-wrap"><div class="admin-card"><h1>Λογιστικά PRO</h1>
<p>Πελατολόγιο, προθεσμίες με υπενθυμίσεις, εξαγωγή σε Excel και λογιστικοί υπολογιστές. Με συνδρομή.</p>
<?php if($m):?><p><a href="?export=1">Λήψη των δεδομένων μου (CSV)</a></p><div class="notice error">Η συνδρομή έληξε. Επικοινώνησε μαζί μας για ανανέωση.</div>
<?php else: if($error):?><div class="notice error"><?=h($error)?></div><?php endif;?><form method="post"><?=token()?><div class="field"><label>Username</label><input name="username" required></div><div class="field"><label>Password</label><input type="password" name="password" required></div><button class="primary-btn" name="login" value="1">Σύνδεση</button></form><p>Για συνδρομή επικοινώνησε μαζί μας.</p><?php endif;?>
<?php if($m):?><form method="post"><?=token()?><button class="small-btn" name="logout" value="1">Αποσύνδεση</button></form><?php endif;?>
</div></main><?php endif; require __DIR__.'/../includes/footer.php';
