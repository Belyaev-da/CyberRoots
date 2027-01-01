const el=id=>document.getElementById(id),db=chrome.storage.local;
let tree='';
function parseTree(raw,url){
 const text=raw.replace(/<Private>\s+[^\s]+|Неизвестно\s+[^\s]+|Умер(?:ла)?(?=\s)/gi,' | ').replace(/\s+/g,' ').split(/\d+%\s*\d+ из \d+ персон/i)[0];
 const rows=[];
 for(const m of text.matchAll(/((?:[А-ЯЁA-Z][а-яёa-z-]+ ){1,3}(?:\([А-ЯЁA-Z][а-яёa-z-]+\) )?)(\d{4}|\?)\s*[–—-]\s*(\d{4}|\?)/g)){
 if(/неизвестно|private/i.test(m[1])||/private>\s*$/i.test(text.slice(0,m.index))||m[1].trim().split(' ').length<2)continue;
 rows.push({text:m[1]+m[2]+' · '+m[3],url,id:''})
 }
 return rows
}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=s=>el('status').textContent=s;
let stop=false,tab,people=[];
const norm=s=>s.toLowerCase().replaceAll('ё','е').match(/[а-яa-z-]+/g)||[];
const index25=new Map();
function prepare25(){
 index25.clear();
 for(const [id,n,b] of people){
 const year=String(b).match(/\d{4}$/)?.[0],parts=norm(n);
 if(!year||parts.length<3)continue;
 if(!index25.has(year))index25.set(year,[]);
 index25.get(year).push({id,parts})
 }
}
function match(text){
 const year=text.match(/\b(?:1[5-9]|20)\d{2}\b/)?.[0],words=new Set(norm(text));
 return (index25.get(year)||[]).filter(x=>x.parts.every(w=>words.has(w))).map(x=>x.id)
}
let lastSearch25=0,previous25='';
async function bounded29(job,limit=15000){
 let timer;
 try{return await Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Вкладка не отвечает. Повторите при следующем запуске.')),limit)})])}
 finally{clearTimeout(timer)}
}
async function scan(mode,url){
 if(mode==='ya'){
 const left=3000-(Date.now()-lastSearch25);
 if(left>0)await wait(left);
 }
 if(stop)throw Error('Пауза');
 if(!tab)tab=await chrome.tabs.create({url,active:false});
 else if(url){
 const old=await chrome.tabs.get(tab.id);
 if(!old.url||old.url!==previous25||old.pendingUrl&&old.pendingUrl!==previous25)throw Error('Рабочая вкладка изменилась. Остановлено без перехода.');
 await chrome.tabs.update(tab.id,{url});
 }
 if(mode==='ya')lastSearch25=Date.now();
 if(url)previous25=url;
 const start=Date.now();
 let last='',since=0,info,attempt=0;const partial=new Map();
 while(attempt<52&&(attempt<2||Date.now()-start<(mode==='ya'?35000:55000))){
 if(attempt||!url)await wait(attempt<4?350:attempt<10?650:1200);attempt++;
 if(stop)throw Error('Пауза');
 const current=await chrome.tabs.get(tab.id);
 info={state:current.status,pending:!!current.pendingUrl,attempt};if(current.pendingUrl||current.status!=='complete'&&(mode==='ya'||Date.now()-start<6000)||current.url==='about:blank')continue;
 if(mode==='ya'&&current.url!==url&&Date.now()-start<1800)continue;
 let r;
 try{
 const result=await bounded29(chrome.scripting.executeScript({target:{tabId:tab.id},injectImmediately:true,args:[mode,url,tree],func:extract}),mode==='ya'?15000:22000);
 r=result[0]?.result;
 }catch(e){
 if(stop||mode==='ya'||!e.message.includes('Вкладка не отвечает'))throw e;
 info.timeout=true;
 if(partial.size||Date.now()-start>=45000)break;
 continue
 }
 if(stop)throw Error('Пауза');
 if(!r)throw Error('Пустой ответ вкладки');
 if(r.error)throw Error(r.error);
 info={...info,...r.info,busy:!!r.busy,rows:r.rows.length};
 if(mode==='god'&&r.raw){
 const parsed=parseTree(r.raw,tree),texts=new Set(r.rows.map(x=>x.text));
 r.rows.push(...parsed.filter(x=>!texts.has(x.text)))
 }
 if(mode==='god')for(const row of r.rows)if(!row.idOnly||!partial.has(row.id))partial.set(row.id||row.text,row);
 if(r.busy||!r.rows.length&&!r.empty||r.rows.length&&r.rows.every(x=>x.idOnly)){last='';continue}
 const signature=JSON.stringify(r.rows);
 if(signature!==last){last=signature;since=Date.now();continue}
 if(Date.now()-since<(r.rows.length?850:2200))continue;
 if(mode==='ya')previous25=current.url||url;else r.rows=[...partial.values()];
 return r;
 }
 const diagnostic={mode,url:url||tree,info:info||{},date:new Date().toISOString()};await db.set({diagnostic,['diagnostic_'+(mode==='ya'?'ya':kind23(tree))]:diagnostic});
 if(partial.size)return {rows:[...partial.values()],partial:true};
 throw Error((mode==='god'?kind23(tree):'Яндекс')+' · Страница не стабилизировалась. Диагностика добавлена в JSON.');
}
function extract(mode,url,tree){
 const text=document.body?.innerText||'',here=new URL(location.href);
 if(/подтвердите, что вы не робот|введите символы|captcha|слишком много запросов|access denied/i.test(text))return {error:'Проверка сайта. Очередь остановлена.'};
 const visible=x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden';
 if(mode==='ya'&&[...document.querySelectorAll('main[aria-busy=true],[role=main][aria-busy=true],[data-testid=search-results][aria-busy=true]')].some(visible))return {busy:true,rows:[]};
 if(mode==='ya'){
 if(here.origin!=='https://yandex.ru'||here.pathname!='/archive/search'||here.searchParams.get('text')!==new URL(url).searchParams.get('text'))return {error:'Проверьте адрес поиска'};
 const rows=[...document.querySelectorAll('a[href]')].filter(a=>visible(a)&&!a.closest('header,footer,nav,[role=navigation]')&&!/^\/archive\/catalog\/root\/?$/.test(a.pathname)&&a.origin===here.origin&&/^\/archive\/(catalog|document|viewer)\//.test(a.pathname)).map(a=>{
 const block=a.closest('article,li,[class*="SearchResult"],[class*="search-result"]')||a.parentElement;
 return {text:(block.innerText||block.textContent||'').trim(),url:a.origin+a.pathname+(new URL(a.href).searchParams?.get('page')?'?page='+new URL(a.href).searchParams.get('page'):'')}
 }).filter(r=>r.text);
 if(!rows.length){
 for(const x of document.querySelectorAll('article,[class*="SearchResult"],[class*="search-result"],[data-testid*="result"]')){
 if(!visible(x)||x.closest('header,footer,nav,[role=navigation]')||x.querySelectorAll('article').length>1)continue;
 const t=x.innerText?.trim();
 if(t&&t.length>30&&t.length<2000&&/фонд|опись|дело|лист|архив/i.test(t))rows.push({text:t,url,review:true});
 }}
 return {rows,info:{length:text.length,links:document.links.length},empty:/ничего не найдено|ничего не нашли|нет результатов|ничего не нашлось|не найдено документов|нашлось 0 документов|нет совпадений|по вашему запросу ничего/i.test(text)}
 }
 const expected=new URL(tree);
 if(here.origin!==expected.origin||here.pathname!==expected.pathname||here.searchParams.get('familyTreeID')!==expected.searchParams.get('familyTreeID'))return {error:'Страница изменилась'};
 if(here.hostname==='familio.org'){
 if(expected.searchParams.get('person')&&expected.searchParams.get('person')!==here.searchParams.get('person'))return {error:'Familio открыл другое дерево'};
 const rows=[];
 for(const x of document.querySelectorAll('[data-person-id],[data-node-id],a[href*="person="],[class*="tree-node"],[class*="person-card"],[class*="TreeNode"],[class*="PersonCard"],svg g')){
 if(!visible(x)||x.querySelectorAll('a[href*="person="],[data-person-id],text').length>6)continue;
 const text=(x.innerText||Array.from(x.querySelectorAll('text'),t=>t.textContent).join(' ')).trim().replace(/\s+/g,' ');
 if(text.length<4||text.length>220||!/[А-ЯЁA-Z][а-яёa-z]{2}/.test(text)||/скрыто|private|неизвестно|добавить персону/i.test(text))continue;
 const id=x.dataset.personId||x.dataset.nodeId||(x.tagName==='A'?new URL(x.href,location.href).searchParams.get('person'):'')||'';
 rows.push({text,id,url:tree})
 }
 return {rows,info:{length:text.length,source:'Familio'}}
 }
 if(here.hostname==='lk.genotek.ru'){
 if(/войти в личный кабинет|авторизуйтесь|введите пароль/i.test(text))return {error:'Genotek · требуется вход в личный кабинет'};
 const byId=new Map();
 for(const owner of document.querySelectorAll('g.node[id^="node_"],.graph-table__node[id^="node-"],[data-person-id],g[id]')){
 const id=owner.dataset.personId||(owner.id||'').replace(/^node[-_]/,'');
 if(!/^[a-f\d]{24}$/i.test(id))continue;
 const card=owner.querySelector('.graph-table__node-user-name,.node__card')||owner;
 if(!visible(owner)&&!visible(card)&&!Array.from(card.querySelectorAll('text,foreignObject,.node__card-content')).some(visible))continue;
 const parts=Array.from(card.querySelectorAll('text,tspan')).filter(t=>!t.querySelector('tspan')).map(t=>t.textContent.trim());
 const values=[parts.join(' '),card.innerText,card.textContent,owner.querySelector('.node__name,.node__title,.node__user-name,foreignObject')?.textContent,owner.getAttribute('aria-label')].filter(Boolean).map(x=>x.trim().replace(/\s+/g,' '));
 const label=values.find(x=>x.length<180&&/[А-ЯЁ][а-яё-]+ [А-ЯЁ][а-яё-]+/.test(x))||values[0]||'';
 if(/private|скрыто/i.test(label))continue;
 const text=label&&label.length<=220?label:'';
 byId.set(id,{text,id,url:tree,idOnly:!text})
 }
 const rows=[...byId.values()];
 if(!rows.length)for(const x of document.querySelectorAll('.graph-table__node-user-name,.node__card,[data-person-id],[class*="person-card" i]')){
 if(!visible(x))continue;
 const label=(x.innerText||x.textContent||'').trim().replace(/\s+/g,' ');
 if(label.length<145&&/[А-ЯЁ][а-яё-]+ [А-ЯЁ][а-яё-]+/.test(label)&&!/Неизвестно|Private/i.test(label))rows.push({text:label,id:'',url:tree})
 }
 return {rows,info:{length:text.length,svg:document.querySelectorAll('svg').length,frames:document.querySelectorAll('iframe').length,cards:document.querySelectorAll('.node__card').length}}
 }
 const rows=[],seen=new Set();
 for(const x of document.querySelectorAll('[data-person-id],[class*="person" i],[class*="individual" i],svg g,[class*="node" i],a[href*="person"]')){
 const raw=x.textContent||'';
 if(raw.length>450||!visible(x))continue;
 const s=(x.innerText||raw).trim().replace(/\s+/g,' ');
 if(s.length<5||s.length>150||/private|неизвестно|поиск персон|скрыто/i.test(s)||!/[а-яa-z]{2,}\s+[а-яa-z]{2,}/i.test(s)||(!/\d{4}/.test(s)&&!x.closest('[data-person-id]')))continue;
 const id=x.closest('[data-person-id]')?.dataset.personId||'';
 if(!seen.has(id+'|'+s)){rows.push({text:s,id,url:tree});seen.add(id+'|'+s)}
 }
 return {rows,raw:text,info:{length:text.length,frames:document.querySelectorAll('iframe').length}}
}
function collapse30(rows){
 const plain=new Map(rows.filter(r=>!r.id).map(r=>[JSON.stringify([r.url,r.text]),r]));
 for(let i=rows.length-1;i>=0;i--){
 const r=rows[i];if(r.id||kind23(r.url)!=='Familio')continue;
 const shorter=r.text.replace(/^(?:Пра(?:\(\d+\))?(?:дедушка|бабушка|вн\. плем\.{3})|Прапрадедушка|Вн\. племянник|Дедушка|Бабушка|Внук|Внучка|Жена|Муж|Отец|Мать|Сын|Дочь)\s+/i,'');
 const target=plain.get(JSON.stringify([r.url,shorter]));
 if(shorter!==r.text&&target){
 target.history=[...new Set([...(target.history||[]),r.text,...(r.history||[])])];
 rows.splice(i,1)
 }
 }
 return rows
}
async function run(mode){
 stop=false;tab=null;el('pause').onclick=()=>stop=true;el('pause').disabled=false;
 try{
 const s=await db.get(['people','progress','godRows']);people=s.people||[];prepare25();
 if(!people.length)throw Error('Сначала загрузите список анкет через значок расширения');
 const perSource25={};
 const key23=r=>JSON.stringify([new URL(r.url).href,r.id?'id:'+r.id:'text:'+r.text.normalize('NFC').replace(/\s+/g,'')]);
 const map=new Map();
 for(const r of collapse30(s.godRows||[])){
 const key=key23(r),prev=map.get(key);
 if(prev&&prev.text!==r.text){prev.history=[...new Set([...(prev.history||[]),r.text,...(r.history||[])])];continue}
 map.set(key,r)
 }
 const errors={};const perSource=perSource25;
 const visited=new Set(),begun=new Date().toISOString();
 async function trees29(){
 const list28=await sources23();
 const enabled=list28.filter(x=>x.on&&kind23(x.url)!=='Вручную').sort((a,b)=>Number(kind23(a.url)==='MyHeritage')-Number(kind23(b.url)==='MyHeritage'));
 if(!enabled.some(x=>!visited.has(x.url)))return;
 await db.set({perSource,run28:{started:begun,sources:enabled.map(x=>kind23(x.url))}});
 for(const site of enabled){
 if(visited.has(site.url))continue;visited.add(site.url);
 if(stop)return;
 const origin=new URL(site.url).origin;
 if(!await chrome.permissions.contains({origins:[origin+'/*']})){errors[site.url]='Нет доступа. Подключите в настройках';perSource[site.url]={error:errors[site.url],observed:0};await db.set({perSource});continue}
 perSource[site.url]={started:new Date().toISOString(),observed:0,state:'loading'};await db.set({perSource});
 tree=site.url;tab=null;const observed=new Set(),began=Date.now();
 const manual=(await db.get('records')).records||[];
 for(const rec of manual.filter(x=>new URL(x.url).href===tree)){
 for(const row of parseTree(rec.text,rec.url))if(!map.has(key23(row)))map.set(key23(row),{...row,candidates:match(row.text),date:rec.date});
 }
 await db.set({godRows:[...map.values()]});
 await db.remove("treeError");let i=0;while(!stop){
 say(site.name+' · в этом проходе '+observed.size+' · всего по всем деревьям '+map.size+' · читаю схему…');
 let result;
 try{result=await scan(mode,i++?null:tree)}catch(e){
 if(stop)return;
 errors[tree]=e.message;break;
 }
 const rows=result.rows;
 if(kind23(tree)==='Familio')collapse30(rows);
 let changed=false;
 for(const r of rows){
 const key=key23(r),old=map.get(key),direct=kind23(tree)==='Genotek'&&r.id&&people.some(x=>x[0]===r.id),candidates=direct?[r.id]:match(r.text);observed.add(key);
 if(direct){r.linkBy='genotek-id';r.localName=people.find(x=>x[0]===r.id)[1]}
 if(r.idOnly&&old?.text)continue;
 if(old&&!r.id&&old.text!==r.text&&old.text.length>=r.text.length){
 if(!old.history?.includes(r.text)){old.history=[...(old.history||[]),r.text];changed=true}continue
 }
 if(old?.text===r.text&&old.localName===r.localName&&JSON.stringify(old.candidates)===JSON.stringify(candidates))continue;
 const history=old&&old.text!==r.text?[...new Set([...(old.history||[]),old.text])]:old?.history||[];
 map.set(key,{...r,candidates,history,date:new Date().toISOString()});changed=true
 }
 perSource[tree].observed=observed.size;
 await db.set(changed?{godRows:[...map.values()],perSource}:{perSource});
 if(result.partial){errors[tree]='Сохранены промежуточные карточки, загрузка не завершена';break}
 if(i<150&&!stop&&kind23(tree)==='MyHeritage'){try{
 const [{result:expanded}]=await bounded29(chrome.scripting.executeScript({target:{tabId:tab.id},args:[tree],func:link=>{
 const u=new URL(link);
 if(location.origin!==u.origin||location.pathname!==u.pathname||new URL(location.href).searchParams.get('familyTreeID')!==u.searchParams.get('familyTreeID'))return false;
 for(const x of document.querySelectorAll('button,[role=button],[aria-label],[title]')){
 const label=(x.getAttribute('aria-label')||x.title||x.innerText||'').trim();
 if(typeof x.click==='function'&&!x.closest('a,form')&&!x.disabled&&!x.dataset.archiveSeen&&x.getClientRects().length&&/^(показать (ещё |еще )?(\d+ )?(родственников|родителей|детей|предков|потомков)|раскрыть ветвь|ещ[ёе] \d+ родственник(?:а|ов)?|show (?:parents|children|ancestors|descendants))$/i.test(label)){x.dataset.archiveSeen='1';x.click();return true}
 }return false
 }}));
 if(expanded)continue;}catch(e){errors[tree]=e.message;}
 }
 break;
 }
 if(stop)return;
 perSource[tree]={idOnly:[...observed].filter(k=>map.get(k)?.idOnly).length,observed:observed.size,ms:Date.now()-began,date:new Date().toISOString(),error:errors[tree]||''};await db.set({perSource});
 }
 const treeError=Object.values(errors).join(' · ');
 await db.set({treeError,sourceErrors:errors});
 }
 let dirty=true;
 const changed29=(changes,area)=>{if(area==='local'&&changes.sites23)dirty=true};
 chrome.storage.onChanged?.addListener(changed29);
 try{
 async function refresh29(){
 if(mode!=='god'||!dirty)return;
 const oldTab=tab,oldUrl=previous25;
 try{while(dirty&&!stop){dirty=false;await trees29()}}finally{tab=oldTab;previous25=oldUrl}
 }
 if(mode==='god'){
 await refresh29();if(stop)return;if(!visited.size&&!Object.keys(errors).length)return say('Подключите дерево в настройках и включите его в списке источников');
 const treeError=Object.values(errors).join(' · ');
 if((await db.get('ya23')).ya23!==true){say('Фрагментов · '+map.size+' · '+treeError);await saveReport();return}
 await db.set({treeStatus:'Переход к Яндексу',treeCount:map.size});
 tab=null;
 }
 const progress=Object.assign(Object.create(null),s.progress||{});
 const {pending22={}}=await db.get('pending22');
 const groups=new Map();
 for(const [id,n] of people){
 const q=norm(n).join(' ');
 if(!groups.has(q))groups.set(q,[]);
 groups.get(q).push(id)
 }
 let count=0,failed=0;const start26=Date.now();let fresh26=0;
 for(const [q,ids] of groups){
 if(dirty&&mode==='god')await refresh29();
 if(stop)break;
 if(Object.hasOwn(progress,q)&&JSON.stringify(progress[q].ids)===JSON.stringify(ids)){
 const prior=progress[q];
 if(prior.skip){count+=ids.length;continue}
 if(prior.key==='ya:'+q){
 const prev=(await db.get(prior.key))[prior.key];
 if(Array.isArray(prev?.rows)){
 const clean=prev.rows.filter(r=>!/^https:\/\/yandex\.ru\/archive\/catalog\/root\/?(?:[?#]|$)/.test(r.url));
 if(clean.length||prev.checked26&&prev.empty){
 if(clean.length!==prev.rows.length)await db.set({[prior.key]:{...prev,rows:clean}});
 count+=ids.length;continue
 }
 }
 }
 }
 if(q.length<3){count+=ids.length;progress[q]={ids,skip:true};await db.set({progress});continue}
 say('Обработано с учётом пропусков · '+count+' из '+people.length+' · '+q);
 const url='https://yandex.ru/archive/search?text='+encodeURIComponent(q);
 say((mode==='god'?Object.entries(perSource25).map(([link,v])=>kind23(link)+' '+v.observed+(v.error?' ⚠':'')).join(' / ')+' · ':'')+'Яндекс · '+count+' из '+people.length+' · '+(fresh26*60000/Math.max(1,Date.now()-start26)).toFixed(1)+' запр./мин · '+q);let response;
 try{response=await scan('ya',url)}catch(e){
 if(stop)return;
 if(!e.message.includes('Диагностика')&&!e.message.includes('Вкладка не отвечает'))throw e;
 pending22[q]=e.message;await db.set({pending22});
 if(++failed>=3)throw Error('Три страницы без распознанной разметки. Прогресс сохранён.');
 continue;
 }
 failed=0;const rows=response.rows;
 const key='ya:'+q;
 const data={url,checked26:true,empty:!!response.empty,date:new Date().toISOString(),rows:[...new Map(rows.map(r=>[JSON.stringify([r.url,r.text]),r])).values()]};
 progress[q]={ids,key};delete pending22[q];
 await db.set({[key]:data,progress,pending22});count+=ids.length;fresh26++;
 }
 if(!stop)await refresh29();
 const done=await db.get(['pending22','treeError','godRows']);
 say((stop?'Пауза':'Проход завершён')+' · Источники '+(done.godRows||[]).length+' фрагментов · Яндекс '+Object.values(progress).filter(x=>x.key).length+' запросов · повторить '+Object.keys(done.pending22||{}).length+' '+(done.treeError||''));
 if(!stop)await saveReport();
 }finally{chrome.storage.onChanged?.removeListener(changed29)}
 }finally{el('pause').disabled=true;el('more').hidden=true}
}
for(const mode of ['ya','god'])el(mode).onclick=()=>navigator.locks.request('archive-run',{ifAvailable:true},async lock=>{
 if(!lock)return say('Очередь уже запущена');
 try{await run(mode)}catch(e){if(!stop)await saveReport();throw e}
 }).catch(e=>say('Пауза · '+e.message));
el('pause').onclick=()=>stop=true;
let saving25;
const saveReport=el('export').onclick=()=>saving25??=(export25().finally(()=>{saving25=null}));
async function export25(){
 try{const folder=await archive24();if(folder){say(el('status').textContent+' · Папка '+folder);return}}catch(e){say('Ошибка записи в папку · '+e.message+' · Скачиваю резервный JSON')}
 const s=await db.get(null);delete s.people;delete s.full24;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Сверка-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
db.get(['people','progress','godRows']).then(s=>say('Анкет · '+(s.people||[]).length+' · Обработано · '+Object.values(s.progress||{}).filter(x=>x.key).flatMap(x=>x.ids).length+' · Фрагментов дерева · '+(s.godRows||[]).length));



async function showConnected(){
 const names=[];
 for(const site of await sources23())if(site.on&&kind23(site.url)!=='Вручную'){
 const allowed=await chrome.permissions.contains({origins:[new URL(site.url).origin+'/*']});
 names.push(site.name+(allowed?' ✓':' · нет доступа'));
 }
 el('connected').textContent='Источники · '+(names.join(' / ')||'Нет деревьев');
}
if(chrome.permissions){showConnected();chrome.storage.onChanged.addListener(changes=>{if(changes.sites23)showConnected()})}

