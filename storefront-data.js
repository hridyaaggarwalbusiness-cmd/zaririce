// The original catalogue is the offline fallback. Published edits are data only.
window.ZariCMS=(()=>{
 const base='https://firestore.googleapis.com/v1/projects/zari-rice/databases/(default)/documents/media/';
 const files=new Map();
 async function media(id){
  if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid media identifier');
  if(!files.has(id))files.set(id,(async()=>{
   const request=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Media unavailable');return (await r.json()).fields;};
   const m=await request(base+id),n=Number(m.count.integerValue);
   if(n<1||n>20)throw Error('Invalid media size');
   const parts=await Promise.all(Array.from({length:n},(_,i)=>request(base+id+'/chunks/'+i).then(x=>Uint8Array.from(atob(x.base64.stringValue),c=>c.charCodeAt(0)))));
   return URL.createObjectURL(new Blob(parts,{type:m.mime.stringValue}));
  })());return files.get(id);
 }
 const slots=new Map(),originals=new Map();
 const labels=['h1','h2','h3','p','figcaption','a','button','em'];
 let index=0;
 for(const section of document.querySelectorAll('main section,footer')){
  const name=section.id||'section-'+(++index);let n=0;
  for(const e of section.querySelectorAll(labels.join(','))){
   if(e.closest('section,footer')!==section||e.closest('#filmContent,#finderResult,#cxStage,#filmStatus')||e.querySelector('input,select'))continue;
   for(const text of e.childNodes){
    if(text.nodeType!==3||!text.textContent.trim())continue;
    const key=name+'-'+(++n);slots.set(key,{node:text,element:e,section:name});originals.set(key,text.textContent);
   }
  }
 }
 function apply(copy={}){for(const [id,{node}] of slots)node.textContent=copy[id]??originals.get(id);}
 function appendFooter(v){
  const footer=document.querySelector('#contact .footer-main');if(!footer)return;
  const box=document.createElement('div');
  function line(text,href){if(!text)return;const e=document.createElement(href?'a':'p');e.textContent=text;if(href)e.href=href;box.append(e);}
  const p=v.profile||{};if(p.phone&&/^[+\d ()-]+$/.test(p.phone))line(p.phone,'tel:'+p.phone);if(p.email&&/^\S+@\S+\.\S+$/.test(p.email))line(p.email,'mailto:'+p.email);line(p.address);line(p.hours);
  const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
  for(const x of Object.values(v.announcements||{}))if(x.visible&&(!x.start||x.start<=day)&&(!x.end||x.end>=day)){line(x.title,x.link?.startsWith('https://')?x.link:null);line(x.message);}
  for(const x of Object.values(v.certificates||{}))if(x.approved&&(!x.expiry||x.expiry>=day)&&x.file?.startsWith('media:')){const a=document.createElement('a');a.textContent=x.name;a.href='#contact';a.onclick=async e=>{e.preventDefault();const link=document.createElement('a');link.href=await media(x.file.slice(6));link.download=x.name;link.click();};box.append(a);}
  if(box.childElementCount)footer.append(box);
 }
 const ready=(async()=>{
   const v=await ZariBusiness.request('published',{signal:AbortSignal.timeout(5000)});if(!v?.initialized)return;
   const d=window.ZARI_DATA;
   for(const k of ['products','recipes','finder']){
    const values=Object.entries(v[k]||{}).filter(([id])=>/^[a-zA-Z0-9_-]+$/.test(id)).map(([id,x])=>({...x,id})).sort((a,b)=>a.order-b.order);
    for(const x of values){
     if(k==='products')x.sizes=Array.isArray(x.sizes)?x.sizes:[];
     if(k==='recipes'){x.steps=Array.isArray(x.steps)?x.steps:[];x.ingredients=(Array.isArray(x.ingredients)?x.ingredients:[]).filter(v=>Array.isArray(v)&&Number.isFinite(Number(v[1])));x.servings=Math.max(1,Number(x.servings)||4);}
     if(x.product && !/^[a-zA-Z0-9_-]+$/.test(x.product))x.product='';
     if(x.image?.startsWith('media:')){try{x.image=await media(x.image.slice(6))}catch{x.image='paddy.webp'}}}
    d[k]=values;
   }
   d.finder=d.finder.filter(f=>d.products.some(p=>p.id===f.product&&p.recommendation!==false));
   apply(v.copy);appendFooter(v);
 })().catch(()=>{});
 return {media,slots,originals,apply,ready};
})();
