if(chrome.storage.local.setAccessLevel)chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'}).catch(()=>console.warn('Ограничение хранилища недоступно'));
async function sources23(){
 const {sites23}=await chrome.storage.local.get('sites23');
 return Array.isArray(sites23)?sites23:[];
}
function kind23(link){
 const u=new URL(link);
 if(u.protocol!=='https:'||u.port||u.username||u.password)return 'Вручную';
 if(['myheritage.com','www.myheritage.com'].includes(u.hostname)&&u.pathname.startsWith('/family-trees/'))return 'MyHeritage';
 if(u.origin==='https://lk.genotek.ru'&&u.pathname.startsWith('/genealogical-tree'))return 'Genotek';
 if(u.origin==='https://familio.org'&&['/tree','/tree/'].includes(u.pathname))return 'Familio';
 return 'Вручную'
}
document.getElementById('settings')?.addEventListener('click',()=>chrome.runtime.openOptionsPage());