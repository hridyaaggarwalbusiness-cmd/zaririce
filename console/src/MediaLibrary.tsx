import {useEffect,useState} from 'react';
import {collection,getDocs,getFirestore,limit,query} from 'firebase/firestore';
import {services,type Row} from './core';
import {mediaURL} from './media';
import {Alert} from './ui';
const originals=Object.keys(import.meta.glob('../../assets/*.{png,webp,jpg,jpeg}')).map(path=>path.split('/').pop()!);
export default function MediaLibrary({choose,imagesOnly=true}:{choose:(s:string)=>void;imagesOnly?:boolean}){
 const [items,I]=useState<Row[]>([]),[term,T]=useState(''),[source,S]=useState('All'),[error,E]=useState('');
 useEffect(()=>{let active=true;(async()=>{const db=getFirestore((await services).auth.app);const s=await getDocs(query(collection(db,'media'),limit(200)));if(active)I(s.docs.map(d=>({...d.data(),id:d.id})))})().catch(e=>E(e.message));return()=>{active=false}},[]);
 const entries:Row[]=[...originals.map(name=>({id:name,name,origin:'Original',mime:'image/'+name.split('.').pop(),ref:'https://zari-rice.web.app/assets/'+name})),...items.filter(r=>/^[a-f0-9]{64}$/.test(r.id)).map(r=>({...r,name:typeof r.name==='string'?r.name:r.id,origin:'Uploaded',ref:'media:'+r.id}))];
 return <details className="library"><summary>Media library</summary><input aria-label="Search media" placeholder="Search media" value={term} onChange={e=>T(e.target.value)}/><select aria-label="Media source" value={source} onChange={e=>S(e.target.value)}>{['All','Original','Uploaded'].map(x=><option key={x}>{x}</option>)}</select><div className="media-list">{entries.filter(r=>(!imagesOnly||r.mime?.startsWith('image/'))&&(source==='All'||r.origin===source)&&r.name.toLowerCase().includes(term.toLowerCase())).map(r=><button key={r.id} onClick={()=>choose(r.ref)}>{r.name}<small>{r.width? r.width+' × '+r.height+' · '+Math.ceil(r.size/1024)+' KB':r.origin}</small></button>)}</div><Alert>{error}</Alert></details>
}
