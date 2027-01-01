'use strict';
const el=id=>document.getElementById(id), db=chrome.storage.local;

let people=[], source=null;
function tell(s){el('status').textContent=s}
function bind(id,event,fn){
 el(id).addEventListener(event,async()=>{try{await fn()}catch(e){tell(e.message)}});
}
function list(selected=''){
 const box=el('person'),term=el('filter').value.toLowerCase();
 box.replaceChildren(new Option('Без привязки к анкете',''));
 for(const [id,n,b] of people){
  const label=[n,b].filter(Boolean).join(' · ');
  if(label.toLowerCase().includes(term))box.add(new Option(label+' №'+id,id));
 }
 box.value=String(selected);if(box.selectedIndex<0)box.selectedIndex=0;
}
bind('file','change',async()=>{
 const file=el('file').files[0];if(!file)return;if(file.size>32000000)throw Error('Список больше 32 МБ');const rows=JSON.parse(await file.text());
 if(!Array.isArray(rows)||!rows.length||rows.length>100000||!rows.every(r=>Array.isArray(r)&&typeof r[0]==='string'&&r[0].length&&typeof r[1]==='string'&&r[1].length<=300&&typeof r[2]==='string')||new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('Выберите файл «Анкеты для поиска.json»');
 await db.set({people:rows,selected:''});people=rows;el('filter').value='';list();tell('Анкет загружено · '+rows.length);
});
bind('filter','input',()=>list());
bind('person','change',async()=>{
 const selected=el('person').value;
 el('query').value=people.find(r=>String(r[0])===selected)?.[1]||'';
 await db.set({selected,query:el('query').value});
});
sources23().then(rows=>{for(const x of rows)if(x.on)el('sites').add(new Option(x.name,x.url));el('god').disabled=!el('sites').value});
bind('god','click',()=>chrome.tabs.create({url:el('sites').value}));
bind('ya','click',async()=>{
 const query=el('query').value.trim();if(!query)return tell('Введите фамилию и место');
 await db.set({query,selected:el('person').value});
 await chrome.tabs.create({url:'https://yandex.ru/archive/search?text='+encodeURIComponent(query)});
});
function capture(links){
 const u=new URL(location.href);
 const ya=u.origin==='https://yandex.ru'&&/^\/archive(\/|$)/.test(u.pathname);
 const saved=links.find(url=>url===u.href);
 if(!ya&&!saved)return null;
 const clean=new URL(saved||u.origin+u.pathname);
 if(ya)for(const k of ['text','page'])if(u.searchParams.has(k))clean.searchParams.set(k,u.searchParams.get(k));
 const panel=[...document.querySelectorAll('dialog[open],[role=dialog],aside,main,[role=main]')].find(x=>x.getClientRects().length&&x.innerText.trim());
 const raw=window.getSelection().toString().trim()||(panel||document.body).innerText.trim();
 return {url:clean.href,title:document.title,date:new Date().toISOString(),text:raw.slice(0,30000),truncated:raw.length>30000};
}
bind('read','click',async()=>{
 source=null;el('save').disabled=true;el('preview').value='';
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 const [res]=await chrome.scripting.executeScript({target:{tabId:tab.id},args:[(await sources23()).filter(x=>x.on).map(x=>x.url)],func:capture});
 if(!res.result)return tell('Добавьте точный адрес страницы в настройках или откройте Яндекс Архивы');
 const {text,...meta}=res.result;
 if(!text)return tell('Текст не найден. Выделите его на странице.');
 source=meta;el('preview').value=text;el('save').disabled=false;
 tell((meta.truncated?'Текст сокращён до 30 000 знаков. ':'')+'Проверьте анкету и текст. '+meta.title);
});
bind('save','click',async()=>{
 const text=el('preview').value.trim(),person=el('person').value;
 if(!source||!text)return tell('Нет текста');
 const {records=[]}=await db.get('records');
 if(records.some(r=>r.person===person&&r.text===text&&r.url===source.url))return tell('Запись уже сохранена');
 records.push({...source,text,person,label:el('person').selectedOptions[0].text,status:'Требует сверки'});
 await db.set({records,selected:person});tell('Сохранено · '+records.length);el('save').disabled=true;
});
bind('download','click',async()=>{
 const {records=[]}=await db.get('records');if(!records.length)return tell('Пока нет записей');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));
 a.download='Архив-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
});
db.get(['people','selected','query','records']).then(s=>{people=s.people||[];list(s.selected);el('query').value=s.query||'';tell('Анкет · '+people.length+' · Записей · '+(s.records||[]).length)}).catch(e=>tell(e.message));

bind('batch','click',()=>chrome.tabs.create({url:chrome.runtime.getURL('batch.html')}));