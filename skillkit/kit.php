<?php require_once __DIR__.'/includes/functions.php'; $pageTitle=tr('Πακέτο επιχείρησης','Business kit'); require __DIR__.'/includes/header.php'; ?>
<style>
.kit{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:30px;padding:40px 7.5%}
#card{border:2px solid var(--c,#101c38);border-radius:18px;padding:28px;text-align:center;max-width:360px;margin:auto;overflow-wrap:anywhere}
#card h2{color:var(--c,#101c38);margin:8px 0}#logo{max-width:160px;max-height:90px}#qr img,#qr canvas{width:200px;height:200px;margin:12px auto}
.kit [hidden]{display:none!important}
@media print{.topbar,footer,.no-print{display:none!important}.kit{display:block;padding:0}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style>
<main class="kit">
<section class="no-print"><h1 style="font-size:32px;letter-spacing:-1px"><?=tr('Πακέτο για την επιχείρησή σου','Your business kit')?></h1>
<div class="field"><label for="name"><?=tr('Όνομα','Name')?></label><input id="name" maxlength="50"></div>
<div class="field"><label for="slogan"><?=tr('Μήνυμα στην καρτέλα','Card message')?></label><input id="slogan" maxlength="90" value="<?=tr('Σκανάρετε για να μας βρείτε','Scan to find us')?>"></div>
<div class="field"><label for="tel"><?=tr('Κινητό με κωδικό χώρας','Mobile with country code')?></label><input id="tel" type="tel" placeholder="30 69..."></div>
<div class="field"><label for="url"><?=tr('Σύνδεσμος (site ή social)','Link (site or social)')?></label><input id="url" type="url" placeholder="https://"></div>
<div class="field"><label for="color"><?=tr('Χρώμα','Colour')?></label><input id="color" type="color" value="#101c38"></div>
<div class="field"><label for="file"><?=tr('Λογότυπο','Logo')?></label><input id="file" type="file" accept="image/*"></div>
<button class="primary-btn" id="print" type="button"><?=tr('Εκτύπωση / PDF','Print / PDF')?></button></section>
<section><div id="card"><img id="logo" alt="" hidden><h2 id="outName"></h2><p id="outSlogan"></p><div id="qr"></div><p id="outTel"></p><small id="outUrl"></small></div>
<p class="no-print" style="text-align:center"><a id="wa" target="_blank" rel="noopener" hidden><?=tr('Δοκιμή συνδέσμου WhatsApp','Test WhatsApp link')?></a></p></section>
</main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
<script>
const $=id=>document.getElementById(id),ids=['name','slogan','tel','url','color'];
try{const s=JSON.parse(localStorage.getItem('kit')||'{}');ids.forEach(i=>{if(s[i])$(i).value=s[i];});}catch(e){}
function draw(){
  $('card').style.setProperty('--c',$('color').value);
  $('outName').textContent=$('name').value;$('outSlogan').textContent=$('slogan').value;
  const n=$('tel').value.replace(/\D/g,'').replace(/^00/,''),u=$('url').value.trim();
  $('outTel').textContent=n?'+'+n:'';$('outUrl').textContent=u;
  $('wa').hidden=n.length<10;$('wa').href='https://wa.me/'+n;
  const target=u||(n.length>=10?'https://wa.me/'+n:'');
  $('qr').innerHTML='';
  if(target&&window.QRCode){try{new QRCode($('qr'),{text:target,width:600,height:600});}catch(e){$('qr').textContent='QR: ✖';}}
  try{localStorage.setItem('kit',JSON.stringify(Object.fromEntries(ids.map(i=>[i,$(i).value]))));}catch(e){}
}
ids.forEach(i=>$(i).addEventListener('input',draw));
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('logo').src=r.result;$('logo').hidden=false;};r.readAsDataURL(f);};
$('print').onclick=()=>window.print();
draw();
</script>
<?php require __DIR__.'/includes/footer.php'; ?>
