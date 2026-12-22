document.querySelector('#run')?.addEventListener('click',()=>{
  const o=document.querySelector('#toolResult .output-text');if(!o)return;
  const slug=window.SKILLKIT_TOOL.slug;
  const add=(name,text)=>{const b=document.createElement('button');b.type='button';b.className='secondary-btn';b.textContent=(window.SKILLKIT_TOOL.lang==='el'?'Λήψη ':'Download ')+name;
    b.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
    document.querySelector('#toolResult').append(' ',b);};
  if(slug==='robots-sitemap'){const [r,s]=o.value.split('\n<!-- sitemap.xml -->\n');add('robots.txt',r.replace('# robots.txt\n',''));add('sitemap.xml',s);}
  else add(slug+'.txt',o.value);
});
