const search=document.querySelector('#toolSearch'),cards=[...document.querySelectorAll('#toolGrid .tool-card')];let active='all';
const plain=s=>(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ς/g,'σ');
function apply(){const q=plain(search.value);let n=0;cards.forEach(c=>{const ok=(active==='all'||c.dataset.category===active)&&plain(c.dataset.search).includes(q);c.hidden=!ok;if(ok)n++;});document.querySelector('#emptyState').hidden=n!==0;}
function setFilter(value){active=value;document.querySelectorAll('.filter').forEach(b=>{const on=b.dataset.filter===value;b.classList.toggle('active',on);});apply();}
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
document.querySelectorAll('.category-tile').forEach(b=>b.addEventListener('click',()=>{setFilter(b.dataset.filter);document.querySelector('#tools').scrollIntoView({behavior:'smooth'});}));
search.addEventListener('input',apply);
