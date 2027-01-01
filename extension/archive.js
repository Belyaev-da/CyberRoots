const storage24=chrome.storage.local;
async function handle24(value){
 const db=await new Promise((ok,no)=>{const r=indexedDB.open('folders24',1);r.onupgradeneeded=()=>r.result.createObjectStore('dir');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 try{return await new Promise((ok,no)=>{const t=db.transaction('dir',value===undefined?'readonly':'readwrite'),o=t.objectStore('dir'),r=value===undefined?o.get('root'):value?o.put(value,'root'):o.delete('root');t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error)})}finally{db.close()}
}
function safe24(s){return String(s||'Без фамилии').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim().slice(0,55).replace(/[. ]+$/,'').replace(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i,'_$&')||'Без имени'}
function ged24(a){
 const keys=Object.keys(a),ids=new Map(keys.map((k,i)=>[k,'@I'+(i+1)+'@'])),fam=new Map(),refs=new Map(keys.map(k=>[k,[]]));
 const line=s=>String(s||'').replace(/[\x00-\x1f\x7f\u2028\u2029]+/g,' ').replace(/@/g,'@@').trim();
 const note=t=>{let s=line(t),r=[];while(s){const part=Array.from(s).slice(0,75).join('');r.push((r.length?'2 CONC ':'1 NOTE ')+part);s=s.slice(part.length)}return r};
 for(const k of keys){
 const rel=a[k].l||[],pp=[...new Set(rel.filter(x=>x[0]==='parent'&&ids.has(x[1])&&x[1]!==k).map(x=>x[1]))];
 function add(pair,child){
 if(!pair.length)return;
 if(pair.length>2||pair.length===2&&a[pair[0]].sex===a[pair[1]].sex){
 if(child)refs.get(child).push(...note('Проверить родителей: '+pair.map(i=>a[i].n).join(', ')));
 else refs.get(k).push(...note('Супруги: '+pair.map(i=>a[i].n).join(', ')));return}
 const key=JSON.stringify(pair.sort());
 if(!fam.has(key))fam.set(key,{pair,children:new Set()});
 if(child)fam.get(key).children.add(child)
 }
 add(pp,k);
 for(const [type,j] of rel)if(ids.has(j)&&j!==k){
 if(type==='spouse')add([k,j]);
 if(type==='adopt'||type==='ward')refs.get(k).push(...note('Дополнительная семейная связь ('+type+'): '+a[j].n))
 }
 }
 const families=[];let n=0;
 for(const {pair,children} of fam.values()){
 const id='@F'+(++n)+'@';families.push('0 '+id+' FAM');
 for(const k of pair){families.push((a[k].sex==='F'?'1 WIFE ':'1 HUSB ')+ids.get(k));refs.get(k).push('1 FAMS '+id)}
 for(const k of children){families.push('1 CHIL '+ids.get(k));refs.get(k).push('1 FAMC '+id)}
 }
 const out=['0 HEAD','1 SOUR CyberRoots','1 SUBM @S1@','1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED','1 CHAR UTF-8','0 @S1@ SUBM','1 NAME CyberRoots'];
 for(const k of keys){
 const v=a[k],name=line(v.n).replaceAll('/','-')||'Неизвестно',parts=name.split(' ');
 out.push('0 '+ids.get(k)+' INDI','1 NAME '+(parts.length>1?parts.slice(1).join(' ')+' /'+parts[0]+'/':name));
 if(['M','F'].includes(v.sex))out.push('1 SEX '+v.sex);
 for(const [tag,raw,place] of [['BIRT',v.b,v.p],['DEAT',v.e,v.q]]){
 const s=line(raw),m=s.match(/^(\d\d?)\.(\d\d?)\.(\d{4})$/);
 const date=m&&+m[2]<=12&&+m[2]>=1&&+m[1]<=31&&+m[1]>=1?+m[1]+' '+'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[+m[2]-1]+' '+m[3]:/^\d{4}$/.test(s)?s:'';
 if(date||place)out.push('1 '+tag);
 if(date)out.push('2 DATE '+date);
 if(place)out.push('2 PLAC '+line(place).slice(0,98));
 if(s&&!date)out.push(...note((tag==='BIRT'?'Рождение: ':'Смерть: ')+s))
 }
 out.push(...refs.get(k));
 for(const t of v.bio||[])out.push(...note(t));
 if(v.warn)out.push(...note('Проверить: '+v.warn))
 }
 return [...out,...families,'0 TRLR',''].join('\r\n')
}
async function archive24(){
 const dir=await handle24();if(!dir)return false;
 if(await dir.queryPermission({mode:'readwrite'})!=='granted')throw Error('Разрешите запись в папку через Настройки');
 const s=await storage24.get(null),a=Object.create(null),byId=new Map();
 for(const [id,n,b] of s.people||[])a[id]={n,b};
 for(const [id,v] of Object.entries(s.full24||{}))if(a[id]&&a[id].n===v.n&&a[id].b===v.b)a[id]=v;
 const root=await dir.getDirectoryHandle('КиберКорни',{create:true}),folder=await root.getDirectoryHandle(new Date().toISOString().replaceAll(':','-')+'-'+crypto.randomUUID().slice(0,6),{create:true});
 async function write(path,text){
 let f=folder;for(const x of path.slice(0,-1))f=await f.getDirectoryHandle(safe24(x),{create:true});
 const w=await(await f.getFileHandle(path.at(-1),{create:true})).createWritable();try{await w.write(text);await w.close()}catch(e){await w.abort().catch(()=>{});throw e}
 }
 const json=x=>JSON.stringify(x);
 await write(['Сверка.json'],json(s));
 const groups=new Map();
 function put(id,r){
 let site='Прочее';try{site=new URL(r.url).hostname}catch{}
 const k=JSON.stringify([site,id]);if(!groups.has(k))groups.set(k,new Map());
 groups.get(k).set(JSON.stringify([r.url,r.text,r.id]),r)
 }
 for(const r of s.records||[])put(r.person||'',r);
 for(const r of s.godRows||[])put(r.candidates?.length===1?r.candidates[0]:'',r);
 for(const entry of Object.values(s.progress||{}))if(entry.key&&s[entry.key])for(const id of entry.ids)for(const r of s[entry.key].rows)put(id,r);
 const iter=groups.entries();let writeError;
 async function worker(){
 for(const [k,g] of iter){
 if(writeError)return;
 try{
 const [site,id]=JSON.parse(k),v=a[id],path=v?[site,v.n.split(' ')[0],v.n.slice(0,28)+' '+String(id).slice(-16)+'-'+byId.get(String(id))]:[site,'Без привязки'];
 await write([...path,'На проверку.json'],json([...g.values()]))
 }catch(e){writeError=e;return}
 }
 }
 Object.keys(a).forEach((id,i)=>byId.set(id,i+1));
 await Promise.all(Array.from({length:Math.min(groups.size,4)},worker));
 if(writeError)throw writeError;
 if(s.ged24!==false&&Object.keys(a).length)await write(['Родословная.ged'],ged24(a));
 if(Object.values(a).some(v=>v.folders?.length)){
 const book=chronicles348(a);
 for(const [surname,text]of book.docs)await write(['Летописи',surname,'Летопись.html'],text);
 await write(['Летописи','index.html'],book.index);
 }
 await write(['Описание.txt'],'Анкет · '+Object.keys(a).length+'. Анкет с полными полями · '+Object.values(a).filter(x=>x.l).length+'.\r\nПоиск и совпадения требуют сверки. Они сохранены отдельно от GEDCOM. Если загружен только краткий список, родственные связи отсутствуют.\r\nДрево жизни 4, 5 или 6 · импортируйте Родословная.ged в отдельную базу соответствующей версии и сохраните её средствами программы. Форматы версий · .at4, .at5 и .atdb.');
 return folder.name
}
