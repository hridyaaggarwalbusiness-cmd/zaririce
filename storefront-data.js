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
   if(e.closest('section,footer')!==section||e.closest('#filmContent,#finderResult,#cxStage,#filmStatus,#filmWatch')||e.querySelector('input,select'))continue;
   for(const text of e.childNodes){
    if(text.nodeType!==3||!text.textContent.trim())continue;
    const key=name+'-'+(++n);slots.set(key,{node:text,element:e,section:name});originals.set(key,text.textContent);
   }
  }
 }
 const legacyCopy=[["ZARI — the art of fine rice. A concept website for Shubh Lakshmi Foods.","ZARI — the art of fine rice, manufactured by Shubh Lakshmi Foods."],["Four ZARI concept rice packs","Four ZARI rice packs"],["Brand concept / illustrative product & facility imagery","Digitally created product & facility imagery"],["Our concept celebrates rice","ZARI celebrates rice"],["Four proposed expressions of ZARI","Four expressions of ZARI"],["Explore the concept packaging","Explore the packaging"],["Concept assortment. Names, available weights and product descriptions are illustrative.","Please contact us to confirm current varieties, pack sizes and availability."],["This concept presents the general rice journey, from paddy selection to the final pack. Actual manufacturing methods and capabilities will be confirmed before launch.","Explore the general rice journey, from paddy selection to the final pack. Contact us for specific manufacturing capabilities."],["Illustrative industry visuals and general processing information. Actual facilities, machinery and procedures are subject to client confirmation.","Explore rice processing, from selection to packaging. Contact us for facility and machinery details."],["Concept facility photograph","Digital facility rendering"],["Factory photographs are illustrative references for the client presentation. The process is a general industry overview.","Digital facility imagery · Rice processing overview."],["Our proposed brand philosophy","Our brand philosophy"],["The ZARI promise / concept","The ZARI promise"],["These are proposed quality priorities, not independently verified claims.","Contact us for current product specifications and quality information."],["ZARI concept rice packaging","ZARI rice packaging"],["ZARI concept varieties","ZARI rice varieties"],["All images in this gallery are generated concept imagery for the client presentation.","Gallery images are digitally created views of rice, packaging and processing."],["Demonstration website — not an official product catalogue.","For product availability and trade inquiries, connect with our team."],["Print concept catalogue","Print product catalogue"],["© ZARI / Shubh Lakshmi Foods — concept presentation · V3.9","© ZARI / Shubh Lakshmi Foods. All rights reserved."],["An elegant concept for memorable meals.","An elegant choice for memorable meals."],["A refined concept for a shared table.","A refined choice for a shared table."],["A simple, graceful everyday concept.","A simple, graceful everyday choice."],["A proposed flagship expression of ZARI, with rich emerald packaging and delicate gold artwork. Designed in the sample catalogue for occasions where aromatic long-grain rice is desired.","Rich emerald packaging and delicate gold artwork, inspired by occasions where aromatic long-grain rice is desired."],["Our burgundy-and-gold packaging concept expresses warmth and tradition. The sample product positioning emphasizes aromatic dishes for family meals and gatherings.","Our burgundy-and-gold packaging expresses warmth and tradition, with inspiration from aromatic dishes for family meals and gatherings."],["An ivory-and-gold packaging direction inspired by purity and understated elegance. In this demonstration it represents a versatile rice choice for everyday recipes.","Ivory-and-gold packaging inspired by purity and understated elegance, with everyday recipes in mind."],["The proposed midnight-blue ZARI pack is a versatile, approachable concept for daily cooking. Final variety and grain specifications require manufacturer confirmation.","The midnight-blue ZARI pack is designed with daily cooking in mind. Contact us to confirm variety and grain specifications."],["story behind the ZARI concept","story behind ZARI"],["The concept showcases how","Our visual story shows how"],["ZARI’s proposed identity","ZARI’s identity"],["the proposed packaging","the packaging"],["Original ZARI concept packaging.","ZARI packaging artwork."],["four proposed expressions","four expressions"],["The proposed ZARI pack family","The ZARI pack family"],["The concept connects agricultural origins","Our visual story connects agricultural origins"],["Actual methods must be confirmed before publication.","Contact us for specific manufacturing details."],["which concept products","which products"],["Illustrative product & facility imagery","Digitally created product & facility imagery"],["Four ZARI rice packs overlooking rice fields and the illustrative Shubh Lakshmi rice mill","Four ZARI rice packs in a digitally created rice field and mill scene"],["Illustrative industry visuals and general processing information. Contact us for facility and machinery details.","Explore rice processing, from selection to packaging. Contact us for facility and machinery details."],["Illustrative facility image","Digital facility rendering"],["Illustrative rice mill facility","Digital rice mill rendering"],["Illustrative rice processing equipment","Digital rice processing equipment rendering"],["Illustrative selection stage","Rice selection visual"],["Illustrative cleaning stage","Rice cleaning visual"],["Illustrative milling stage","Rice milling visual"],["Illustrative sorting stage","Rice sorting visual"],["Illustrative quality review stage","Rice quality review visual"],["Illustrative packaging stage","Rice packaging visual"],["Illustrative processing stages","Rice processing stages"],["Facility imagery is illustrative. The process is a general industry overview.","Digital facility imagery · Rice processing overview."],["Illustrative a thoughtful beginning","Rice selection visual"],["Illustrative precision and consistency","Rice grading visual"],["Illustrative quality with transparency","Rice inspection visual"],["Illustrative care beyond the grain","Rice packing visual"],["Explore the visual story of ZARI. Gallery images are generated illustrations of rice, packaging and processing.","Explore the visual story of ZARI through digitally created images of rice, packaging and processing."],["Gallery images are generated illustrations of rice, packaging and processing.","Gallery images are digitally created views of rice, packaging and processing."],["Illustrative rice processing facility, not an actual site photograph.","Digital rice processing facility rendering."],["Actual process and quality specifications are to be confirmed.","Contact us for process and quality specifications."],["Verified quality parameters, testing records and applicable certificates can be added here after approval by Shubh Lakshmi Foods.","Contact Shubh Lakshmi Foods for quality parameters, testing records and applicable certificates."],["Confirm product-specific details on the final specification sheet.","Refer to the product specification sheet for details."],["Use the water ratio and cooking method recommended for the rice variety; the listed amount is illustrative.","Follow the water ratio and cooking method recommended for your rice variety."],["Illustrative recommendation","Suggested pairing"],["AI-generated illustrative imagery.","AI-generated image."],["Illustrative examples · fictional reviews, not actual customer feedback. Sample ratings are excluded from live statistics.","Fictional examples, not customer reviews. Excluded from live ratings."],["Live rating summary is empty. Fictional examples below are for layout review only.","No live ratings yet. Fictional examples appear below."]];
 function publicCopy(value){if(typeof value!=='string')return value;for(const [before,after] of legacyCopy)value=value.split(before).join(after);return value;}
 function apply(copy={}){for(const [id,{node}] of slots)node.textContent=publicCopy(copy[id]||originals.get(id));}
 function appendFooter(v){
  const profile=document.getElementById('zf-profile'),updates=document.getElementById('zf-updates');if(!profile||!updates)return;
  const p=v.profile||{};
  function field(key,text,href){
   const holder=profile.querySelector('[data-contact-field="'+key+'"] [data-contact-value]');if(!holder)return;
   const value=typeof text==='string'?text.trim():'';holder.replaceChildren();holder.classList.toggle('is-empty',!value);
   if(!value){holder.textContent='Not yet listed';return;}
   if(href){const link=document.createElement('a');link.textContent=value;link.href=href;holder.append(link);}else holder.textContent=value;
  }
  const phoneLink=text=>typeof text==='string'&&/^\+?[\d ()-]+$/.test(text.trim())&&/\d/.test(text)?'tel:'+text.replace(/[^+\d]/g,''):null;
  for(const key of ['phone','wholesalePhone','distributorPhone'])field(key,p[key],phoneLink(p[key]));
  field('email',p.email,typeof p.email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())?'mailto:'+p.email.trim():null);
  const wa=typeof p.whatsapp==='string'&&/^\+?[\d ()-]+$/.test(p.whatsapp.trim())?p.whatsapp.replace(/\D/g,''):'';
  field('whatsapp',p.whatsapp,wa.length>=8&&wa.length<=15?'https://wa.me/'+wa+(p.whatsappMessage?'?text='+encodeURIComponent(p.whatsappMessage):''):null);
  for(const key of ['hours','factoryAddress','registeredOffice','address'])field(key,p[key]);
  updates.replaceChildren();
  function line(text,href){if(!text)return;const e=document.createElement(href?'a':'p');e.textContent=text;if(href)e.href=href;updates.append(e);}
  const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
  for(const x of Object.values(v.announcements||{}))if(x.visible&&(!x.start||x.start<=day)&&(!x.end||x.end>=day)){line(x.title,x.link?.startsWith('https://')?x.link:null);line(x.message);}
  for(const x of Object.values(v.certificates||{}))if(x.approved&&(!x.expiry||x.expiry>=day)&&x.file?.startsWith('media:')){const a=document.createElement('a');a.textContent=x.name;a.href='#contact';a.onclick=async e=>{e.preventDefault();const link=document.createElement('a');link.href=await media(x.file.slice(6));link.download=x.name;link.click();};updates.append(a);}
  updates.hidden=!updates.childElementCount;
 }
 const ready=(async()=>{
   const v=await ZariBusiness.request('published',{signal:AbortSignal.timeout(5000)});if(!v?.initialized)return;
   const d=window.ZARI_DATA;
   for(const k of ['products','recipes','finder']){
    const values=Object.entries(v[k]||{}).filter(([id])=>/^[a-zA-Z0-9_-]+$/.test(id)).map(([id,x])=>({...x,id})).sort((a,b)=>a.order-b.order);
    for(const x of values){
     if(k==='products'){x.sizes=Array.isArray(x.sizes)?x.sizes:[];for(const key of ['name','label','summary','description','use','tone'])if(typeof x[key]==='string')x[key]=publicCopy(x[key]);}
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
