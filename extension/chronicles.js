function chronicles348(A){
 const groups=new Map(),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 for(const [id,v] of Object.entries(A)){
 let fam=(v.folders||[]).filter(n=>n&&n!=='00 Общие материалы'&&n!=='Без фамилии');
 if(!fam.length)fam=['Без фамилии'];
 for(const n of new Set(fam)){if(!groups.has(n))groups.set(n,[]);groups.get(n).push(id)}
 }
 const css='<style>body{margin:auto;max-width:890px;padding:4vw;background:#faf9f4;color:#172e2a;font:17px/1.53 Segoe UI,sans-serif}h1,h2{font-family:Georgia,serif;font-weight:400}h1{font-size:38px}article{padding:18px 22px;margin:15px 0;background:white;break-inside:avoid;border-top:3px solid #48887c;border-radius:12px}small{color:#465f57}p{white-space:pre-line;overflow-wrap:anywhere}a{color:#065c56}h2{margin:0}aside{background:#e2eee6;padding:20px;border-radius:12px}details{margin:10px 0}summary{cursor:pointer} @media print{body{padding:0;background:white}details>*{display:block}}</style>';
 const wrap=(t,body)=>'<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(t)+'</title>'+css+'<body>'+body+'</body></html>';
 const docs=new Map();let list='';
 for(const n of [...groups.keys()].sort((a,b)=>a.localeCompare(b,'ru'))){
 const ids=groups.get(n),year=k=>Number(String(A[k].b||'').match(/\d{4}/)?.[0]||9999);
 ids.sort((a,b)=>year(a)-year(b)||A[a].n.localeCompare(A[b].n,'ru'));
 const known=ids.filter(k=>year(k)<9999),places=new Map(),keyset=new Set(ids),left=new Set(ids);let branches=0;
 for(const id of known){const place=A[id].p;if(place)places.set(place,(places.get(place)||0)+1)}
 while(left.size){branches++;const q=[left.values().next().value];left.delete(q[0]);for(const k of q)for(const [,j] of A[k].l||[])if(left.delete(j))q.push(j)}
 const title=n==='Без фамилии'?'Анкеты без установленной фамилии':'Летопись · '+n;
 let body='<small>СЕМЕЙНЫЙ АРХИВ &nbsp; / &nbsp; '+new Date().toLocaleDateString('ru-RU')+'</small><h1>'+esc(title)+'</h1><aside>Анкет в подборке · '+ids.length+'. Групп, связанных внутри подборки, · '+branches+'. ';
 if(known.length){const v=A[known[0]];body+='Самая ранняя указанная дата рождения в подборке относится к персоне «'+esc(v.n)+'» ('+esc(v.b)+'). '}
 if(places.size)body+='Места рождения по семейной базе · '+[...places].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>esc(k)+' ('+v+')').join(' · ')+'. ';
 body+='Данные сгруппированы по фамильным папкам. Общая фамилия сама по себе не устанавливает родство.</aside>';
 for(const id of ids){
 const v=A[id];let lines=[];
 if(v.b||v.p)lines.push('Рождение · '+[v.b,v.p].filter(Boolean).join(' · '));
 if(v.e||v.q)lines.push('Смерть · '+[v.e,v.q].filter(Boolean).join(' · '));
 for(const [t,label] of [['parent','Родители'],['spouse','Супруги'],['child','Дети'],['adopt','Дополнительная связь'],['ward','Дополнительная связь']]){
 const relatives=(v.l||[]).filter(x=>x[0]===t&&A[x[1]]).map(x=>A[x[1]].n);
 if(relatives.length)lines.push(label+' · '+relatives.join(', '))
 }
 if(v.t)lines.push(v.t);
 for(const line of v.bio||[])if(!lines.includes(line)&&!line.startsWith('По состоянию на '))lines.push(line);
 body+='<article><h2>'+esc(v.n)+'</h2>'+(v.warn?'<p>⚠ '+esc(v.warn)+'</p>':'')+lines.map(l=>'<p>'+esc(l)+'</p>').join('')+'<small>'+esc(v.s||'Семейная база')+' · '+esc(id)+'</small></article>';
 }
 docs.set(n,wrap(title,body));list+='<p><a href="'+encodeURIComponent(n)+'/Летопись.html">'+esc(n)+'</a> · '+ids.length+'</p>'
 }
 return {docs,index:wrap('Фамильные летописи','<h1>Фамильные летописи</h1><p>Подборок · '+docs.size+'. Для поиска нажмите Ctrl+F.</p>'+list)}
}