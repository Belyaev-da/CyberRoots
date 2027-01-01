const get=id=>document.getElementById(id),msg=t=>document.querySelector('output[role=status]').textContent=t;
const needAccess=url=>['Genotek','Familio'].includes(kind23(url));
const perm=url=>({origins:[new URL(url).origin+'/*']});
get('fam').onclick=()=>{get('name').value='Familio';get('url').value='';get('url').focus();msg('Вставьте адрес своего дерева Familio и нажмите «Добавить источник»')};
get('gen').onclick=()=>{get('name').value='Genotek';get('url').value='https://lk.genotek.ru/genealogical-tree';document.querySelector('form').requestSubmit()};
async function write(rows){await chrome.storage.local.set({sites23:rows});await render();msg('Сохранено')}
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault();
 try{
 const u=new URL(get('url').value.trim()),name=get('name').value.trim();
 if(!name||u.href.length>4096||[...u.searchParams.keys()].some(k=>/token|pass(word)?|session|signature|secret|auth|api.?key|credential|^code$/i.test(k))||u.protocol!=='https:'||u.port||u.username||u.password||/token|password|session|signature|secret|[?&#](code|key|auth)=/i.test(u.href))throw Error('Нужны название и постоянная ссылка HTTPS без ключей доступа');
 u.searchParams.sort();
 const url=u.href;
 if(needAccess(url)&&!await chrome.permissions.request(perm(url)))throw Error('Для автоматического чтения нужно разрешить доступ к сайту');
 const rows=await sources23();
 const existing=rows.find(x=>x.url===url);if(existing){existing.on=true;await write(rows);msg('Источник подключён · '+existing.name);return}
 rows.push({name,url,on:true});await write(rows);e.target.reset();msg('Источник подключён · '+name)
 }catch(err){msg(err.message)}
};
async function render(){
 const rows=await sources23();get('list').replaceChildren();
 for(const x of rows){
 const box=document.createElement('section'),check=document.createElement('input'),label=document.createElement('label'),link=document.createElement('small'),del=document.createElement('button'),open=document.createElement('button');
 check.type='checkbox';check.checked=x.on;label.append(check,' '+x.name+' · '+kind23(x.url));link.textContent=x.url;
 check.onchange=async()=>{if(check.checked&&needAccess(x.url)&&!await chrome.permissions.request(perm(x.url))){check.checked=false;return msg('Доступ не разрешён')}x.on=check.checked;await write(rows)};
 open.textContent='Открыть';open.onclick=()=>chrome.tabs.create({url:x.url});
 del.textContent='Убрать ссылку';del.onclick=()=>{if(confirm('Убрать источник «'+x.name+'» из списка?'))write(rows.filter(y=>y!==x))};
 box.append(label,link,open,del);get('list').append(box)
 }
}
get('ya').onchange=async()=>{await chrome.storage.local.set({ya23:get('ya').checked});msg('Сохранено')};
chrome.storage.local.get('ya23').then(s=>get('ya').checked=s.ya23===true);render();
const info24=t=>get('info24').textContent=t;
async function show24(){const dir=await handle24(),s=await storage24.get(['full24','ged24']);get('ged24').checked=s.ged24!==false;info24((dir?'Папка · '+dir.name:'Папка не выбрана')+' · Полных анкет · '+Object.keys(s.full24||{}).length)}
get('choose24').onclick=async()=>{try{const dir=await window.showDirectoryPicker({mode:'readwrite',id:'cyberroots'});await handle24(dir);await show24()}catch(e){if(e.name!=='AbortError')info24(e.message)}};
get('off24').onclick=async()=>{await handle24(null);await show24()};
get('ged24').onchange=()=>storage24.set({ged24:get('ged24').checked});
get('load24').onchange=async e=>{try{
 const file=e.target.files[0];if(!file)return;if(file.size>64000000)throw Error('Файл больше 64 МБ');const a=JSON.parse(await file.text());
 if(!a||Array.isArray(a)||!Object.keys(a).length||Object.keys(a).length>100000||!Object.values(a).every(x=>x&&typeof x.n==='string'&&x.n.length<=300&&typeof x.b==='string'&&Array.isArray(x.l)&&x.l.every(r=>Array.isArray(r)&&typeof r[1]==='string'&&Object.hasOwn(a,r[1]))&&Array.isArray(x.bio)&&x.bio.every(t=>typeof t==='string')))throw Error('Выберите «Дерево для экспорта.json»');
 const {people=[]}=await storage24.get('people');
 if(people.length&&!people.some(([id,n])=>a[id]?.n===n))throw Error('Список анкет относится к другому дереву');
 await storage24.set({full24:a,...(!people.length?{people:Object.entries(a).map(([id,v])=>[id,v.n,v.b])}:{})});await show24()
}catch(e){info24(e.message)}};
get('now24').onclick=async()=>{get('now24').disabled=true;try{
 const d=await handle24();if(!d)throw Error('Сначала выберите папку');
 if(await d.requestPermission({mode:'readwrite'})!=='granted')throw Error('Запись не разрешена');
 info24('Сохраняю…');info24('Готово · '+d.name+'/КиберКорни/'+await archive24())
}catch(e){info24(e.message)}finally{get('now24').disabled=false}};
show24().catch(e=>info24(e.message));