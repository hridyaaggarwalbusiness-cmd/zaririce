import {mountImagePins} from './imagePins';
import MediaLibrary from './MediaLibrary';
import {useEffect,useRef,useState} from 'react';
import {change,rows,serverTimestamp,uid,validUrl,type Data} from './core';
import {Alert,Field,useAction,type Context} from './ui';
import {mediaURL,publishFile,uploadFile} from './media';
interface Slot{key:string;section:string;name:string;image:boolean;element:HTMLElement;original:string}
export default function Editor(c:Context){
 const frame=useRef<HTMLIFrameElement>(null),[list,L]=useState<Slot[]>([]),[current,C]=useState(''),[section,S]=useState(''),[width,W]=useState('100%'),[draft,D]=useState<Data>(()=>c.data.drafts?.website||{}),[dirty,F]=useState(false),[value,V]=useState(''),[pick,P]=useState(true);const a=useAction();const selected=list.find(x=>x.key===current);
 const revision=useRef(0);
 const stopPins=useRef<()=>void>(()=>{});useEffect(()=>()=>stopPins.current(),[]);
 const latest=useRef({pick,list,draft});latest.current={pick,list,draft};
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(dirty)e.preventDefault()};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty]);
 const doc=()=>frame.current?.contentDocument,win=()=>frame.current?.contentWindow as any;
 function choose(slot:Slot){C(slot.key);S(slot.section);V(latest.current.draft[slot.key]??(slot.image?c.data.images?.[slot.key.slice(4)]:c.data.published?.copy?.[slot.key])??(slot.image?'':slot.original));}
 function discover(){
  const d=doc(),cms=win()?.ZariCMS;if(!d||!cms)return;
  const slots:Slot[]=Array.from(cms.slots,([key,x]:any)=>({key,section:x.section,name:x.node.textContent.slice(0,64),element:x.element,image:false,original:cms.originals.get(key)}));
  for(const e of d.querySelectorAll<HTMLElement>('[data-slot]')){const id='img:'+e.dataset.slot;if(slots.some(x=>x.key===id))continue;
   slots.push({key:id,section:e.closest('section,footer,dialog')?.id||'Storefront',name:(e as HTMLImageElement).alt||e.dataset.slot!,element:e,image:true,original:e.dataset.original!});
  }
  L(slots);return slots;
 }
 async function showDraft(changes:Data){
  const sequence=++revision.current;const w=win();if(!w?.ZariCMS||!w.ZariImages)return;await Promise.all([w.ZariCMS.ready,w.ZariImages.ready]);
  w.ZariCMS.apply({...c.data.published?.copy,...Object.fromEntries(Object.entries(changes).filter(([k])=>!k.startsWith('img:')))});
  const images={...c.data.images};for(const [k,v] of Object.entries(changes))if(k.startsWith('img:'))images[k.slice(4)]=v;
  const result=await Promise.all(Object.entries(images).map(async([k,v])=>[k,v?(String(v).startsWith('media:')?await mediaURL(String(v)):await w.ZariImages.resolve(v)):null]));
  if(sequence===revision.current)w.ZariImages.replace(Object.fromEntries(result));
 }
 async function setup(){
  const w=win(),d=doc();if(!d||!w.ZariCMS)return;await w.ZariCMS.ready;await w.ZariImages.ready;
  const style=d.createElement('style');style.textContent='[data-zari-hover]{outline:2px solid #b89a60!important;outline-offset:2px;cursor:crosshair!important}';d.head.append(style);
  const slotAt=(e:Event)=>{const target=e.target as HTMLElement;return latest.current.list.find(s=>s.element===target)||latest.current.list.find(s=>s.element.contains(target));};
  d.addEventListener('pointerover',e=>{d.querySelector('[data-zari-hover]')?.removeAttribute('data-zari-hover');if(latest.current.pick)slotAt(e)?.element.setAttribute('data-zari-hover','')});
  d.addEventListener('click',e=>{if(latest.current.pick){const slot=slotAt(e);if(slot){e.preventDefault();e.stopImmediatePropagation();choose(slot);}}if((e.target as HTMLElement).closest('#leadBtn')){e.preventDefault();e.stopImmediatePropagation()}},true);
  d.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation()},true);
  stopPins.current();
  stopPins.current=mountImagePins(d,()=>latest.current.pick,element=>{
   const slot=discover()?.find(s=>s.key==='img:'+element.dataset.slot);
   if(slot)choose(slot);
  });
  discover();await showDraft(latest.current.draft);
 }
 function setDraft(next:Data){D(next);F(true);return showDraft(next);}
 async function publish(keys:string[]){
  if(!keys.length)throw Error('No changes selected.');
  const updates:Data={},left={...draft};for(const key of keys){
   const image=key.startsWith('img:'),field=image?key.slice(4):key,path=image?'images/'+field:'published/copy/'+key;
   const val=draft[key];if(val===undefined)continue;if(image&&val)await publishFile(val);
   updates[path]=val||null;updates['versions/'+uid()]={path,previous:(image?c.data.images?.[field]:c.data.published?.copy?.[key])||null,next:val||null,at:serverTimestamp(),by:c.email};delete left[key];
  }
  updates['drafts/website']=Object.keys(left).length?left:null;await change('Publish website edits','website',updates);D(left);F(false);
 }
 const sections=[...new Set(list.map(x=>x.section))];
 return <><div className="toolbar"><label>Preview width <select value={width} onChange={e=>W(e.target.value)}>{[['100%','Desktop'],['1100px','Laptop'],['768px','Tablet'],['390px','Mobile']].map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label><button aria-pressed={pick} onClick={()=>{P(!pick);discover()}}>{pick?'Select elements':'Navigate preview'}</button><button onClick={discover}>Refresh elements</button><button disabled={a.busy} onClick={()=>a.run(async()=>{await change('Save website draft','website',{'drafts/website':draft});F(false)},'Private draft saved.')}>Save draft</button><button disabled={a.busy||!Object.keys(draft).length} className="primary" onClick={()=>a.run(()=>publish(Object.keys(draft)),'Published to the storefront.')}>Publish all ({Object.keys(draft).length})</button></div>
 <div className="editor-layout"><aside><h3>Sections</h3>{sections.map(k=><button aria-pressed={k===section} key={k} onClick={()=>{S(k);const s=list.find(s=>s.section===k);s?.element.scrollIntoView({block:'center'});if(s)choose(s)}}>{k}</button>)}</aside><div className="device"><iframe ref={frame} style={{width}} title="Storefront draft preview" src="/preview/" onLoad={()=>a.run(setup,'')}/></div><aside><h3>Inspector</h3><select aria-label="Element" value={current} onChange={e=>{const s=list.find(x=>x.key===e.target.value);if(s){choose(s);s.element.scrollIntoView({block:'center'})}}}><option value="">Select an element</option>{list.filter(s=>!section||s.section===section).map(x=><option value={x.key} key={x.key}>{x.name}</option>)}</select>
 {selected&&<><Field label={selected.image?'Image link or media reference':'Text'}><textarea value={value} maxLength={4000} onChange={e=>V(e.target.value)}/></Field>{selected.image&&<><small>Original: {selected.original} {selected.element instanceof (win()?.HTMLImageElement||HTMLImageElement)?' · '+(selected.element as HTMLImageElement).naturalWidth+' × '+(selected.element as HTMLImageElement).naturalHeight:''}</small><MediaLibrary choose={V}/><input aria-label="Upload image" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)a.run(async()=>V(await uploadFile(f)),'Original file stored privately.')}}/></>}<button onClick={()=>a.run(async()=>{if(selected.image&&value&&!value.startsWith('media:')&&!validUrl(value))throw Error('Use an HTTPS image link.');await setDraft({...draft,[current]:value})},'Preview updated.')}>Apply to preview</button><button onClick={()=>a.run(()=>setDraft({...draft,[current]:selected.image?'':selected.original}),'Original previewed.')}>Restore original</button><button disabled={!(current in draft)||a.busy} onClick={()=>a.run(()=>publish([current]),'Selected change published.')}>Publish selected</button></>}
 <h3>Published history</h3>{rows(c.data.versions).filter(r=>r.path?.startsWith('images/')||r.path?.startsWith('published/copy/')).sort((a,b)=>b.at-a.at).slice(0,25).map(r=><details key={r.id}><summary>{r.path} · {new Date(r.at).toLocaleDateString()}</summary><p>Before: {String(r.previous??'Original')}</p><p>After: {String(r.next??'Original')}</p><button onClick={()=>a.run(()=>setDraft({...draft,[r.path.startsWith('images/')?'img:'+r.path.slice(7):r.path.slice(15)]:r.previous||''}),'Previous version added to draft.')}>Preview restoration</button></details>)}<h3>Draft changes</h3>{Object.keys(draft).map(k=><p key={k}>{k}</p>)}<button disabled={!Object.keys(draft).length} onClick={()=>{if(confirm('Discard the saved and current website draft?'))a.run(async()=>{await change('Discard website draft','website',{'drafts/website':null});await setDraft({});F(false)},'Draft discarded.')}}>Discard draft</button></aside></div><Alert>{a.message}</Alert></>
}
