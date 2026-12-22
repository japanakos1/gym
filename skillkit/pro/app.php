<?php if(!defined('PRO_OK')){http_response_code(403);exit;} ?>
<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SKILLKIT Λογιστικά</title>
<style>:root{color-scheme:light dark}body{font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:16px}section{border:1px solid #8886;border-radius:12px;padding:16px;margin:14px 0}input,textarea,button{font:inherit;width:100%;box-sizing:border-box;padding:9px;margin:4px 0 10px}p{font-weight:bold}</style></head><body>
<h1>SKILLKIT · Λογιστικά</h1>
<section><h2>Έλεγχος ΑΦΜ</h2><input id="afm" inputmode="numeric" aria-label="ΑΦΜ"><button onclick="afmCheck()">Έλεγχος</button><p id="afmOut"></p></section>
<section><h2>Έλεγχος IBAN</h2><input id="iban" value="GR" aria-label="IBAN"><button onclick="ibanCheck()">Έλεγχος</button><p id="ibanOut"></p></section>
<section><h2>Τιμολόγιο με παρακράτηση</h2><label>Καθαρή αξία (€)<input id="net" type="number" step="any" value="1000"></label><label>ΦΠΑ (%)<input id="vr" type="number" value="24"></label><label>Παρακράτηση (%)<input id="wr" type="number" value="20"></label><button onclick="calc()">Υπολογισμός</button><p id="calcOut"></p><small>Παρακράτηση μόνο για καθαρό ποσό άνω των 300 €. Υπάρχουν εξαιρέσεις.</small></section>
<section><h2>Υπενθύμιση δικαιολογητικών</h2><input id="who" placeholder="Όνομα πελάτη"><textarea id="docs" rows="4" placeholder="Ένα έγγραφο ανά γραμμή"></textarea><button onclick="msg()">Δημιουργία</button><textarea id="msgOut" rows="8" aria-label="Μήνυμα"></textarea><button onclick="save()">Λήψη .txt</button></section>
<script>
const $=id=>document.getElementById(id),eur=x=>x.toLocaleString('el-GR',{style:'currency',currency:'EUR'});
function afmCheck(){const a=$('afm').value.trim();const ok=/^\d{9}$/.test(a)&&a!=='000000000'&&[...a.slice(0,8)].reduce((s,d,i)=>s+d*2**(8-i),0)%11%10===+a[8];$('afmOut').textContent=ok?'✅ Σωστή μορφή (δεν ελέγχει αν υπάρχει στην ΑΑΔΕ)':'❌ Μη έγκυρος ΑΦΜ';}
function ibanCheck(){const s=$('iban').value.replace(/\s/g,'').toUpperCase();let ok=/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)&&(!s.startsWith('GR')||s.length===27);if(ok){let r=0;for(const c of s.slice(4)+s.slice(0,4))for(const d of String(parseInt(c,36)))r=(r*10+ +d)%97;ok=r===1;}$('ibanOut').textContent=ok?'✅ Έγκυρο IBAN (δεν ελέγχει τον δικαιούχο)':'❌ Μη έγκυρο IBAN';}
function calc(){const n=+$('net').value;if(!(n>0)){$('calcOut').textContent='Δώσε ποσό.';return;}const v=n*$('vr').value/100,w=n>300?n*$('wr').value/100:0;$('calcOut').textContent=`ΦΠΑ: ${eur(v)} · Παρακράτηση: ${eur(w)} · Πληρωτέο: ${eur(n+v-w)}`;}
function msg(){$('msgOut').value=`Καλησπέρα ${$('who').value},\n\nγια να προχωρήσουμε χρειαζόμαστε:\n${$('docs').value.split('\n').filter(x=>x.trim()).map(x=>'• '+x.trim()).join('\n')}\n\nΕυχαριστούμε!`;}
function save(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('msgOut').value],{type:'text/plain;charset=utf-8'}));a.download='ypenthymisi.txt';a.click();}
</script></body></html>
