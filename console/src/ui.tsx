import {useState} from 'react';
import {csv,type Row,type Data,errorText} from './core';
export function Alert({children}:{children:React.ReactNode}){return <p role="status" className="alert">{children}</p>}
export function Metric({label,value}:{label:string,value:string|number}){return <article className="metric"><small>{label}</small><strong>{value}</strong></article>}
export function Field({label,children}:{label:string,children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
export interface Column {key:string;label:string;format?:(r:Row)=>string}
export function Table({title,data,columns,onOpen,bulk}:{title:string;data:Row[];columns:Column[];onOpen?:(r:Row)=>void;bulk?:(r:Row[])=>void}){
 const key='zari-table-'+title;
 const [q,setQ]=useState(''),[sort,setSort]=useState(''),[desc,setDesc]=useState(false),[page,setPage]=useState(0),[sel,setSel]=useState<string[]>([]),[choose,setChoose]=useState(false);
 const [hidden,setHidden]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}});
 const cols=columns.filter(c=>!hidden.includes(c.key));
 const value=(r:Row,c:Column)=>c.format?c.format(r):String(r[c.key]??'');
 const list=data.filter(r=>columns.some(c=>value(r,c).toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>{const col=columns.find(c=>c.key===sort);return col?value(a,col).localeCompare(value(b,col),undefined,{numeric:true})*(desc?-1:1):0});
 const pages=Math.max(1,Math.ceil(list.length/25)),at=Math.min(page,pages-1),slice=list.slice(at*25,at*25+25);
 const selected=list.filter(r=>sel.includes(r.id));
 return <section className="panel"><header><h2>{title}</h2><span>{list.length} records</span></header><div className="toolbar"><input aria-label={'Search '+title} placeholder={'Search '+title.toLowerCase()} value={q} onChange={e=>{setQ(e.target.value);setPage(0)}}/><button onClick={()=>setChoose(!choose)}>Columns</button><button disabled={!list.length} onClick={()=>csv(title+'.csv',(selected.length?selected:list).map(r=>Object.fromEntries(cols.map(c=>[c.label,value(r,c)]))))}>Export CSV</button>{bulk&&<button disabled={!selected.length} onClick={()=>bulk(selected)}>Edit selected ({selected.length})</button>}</div>
 {choose&&<div className="toolbar">{columns.map(c=><label key={c.key}><input type="checkbox" checked={!hidden.includes(c.key)} disabled={cols.length===1&&cols[0]===c} onChange={()=>{const next=hidden.includes(c.key)?hidden.filter(k=>k!==c.key):[...hidden,c.key];setHidden(next);localStorage.setItem(key,JSON.stringify(next))}}/>{c.label}</label>)}</div>}
 <div className="scroll"><table><thead><tr><th><input aria-label="Select page" type="checkbox" checked={!!slice.length&&slice.every(r=>sel.includes(r.id))} onChange={e=>setSel(e.target.checked?[...new Set([...sel,...slice.map(r=>r.id)])]:sel.filter(id=>!slice.some(r=>r.id===id)))}/></th>{cols.map(c=><th key={c.key}><button onClick={()=>{setDesc(sort===c.key?!desc:false);setSort(c.key)}}>{c.label} {sort===c.key?(desc?'↓':'↑'):''}</button></th>)}{onOpen&&<th/>}</tr></thead><tbody>{slice.map(r=><tr key={r.id}><td><input aria-label={'Select '+r.id} type="checkbox" checked={sel.includes(r.id)} onChange={()=>setSel(sel.includes(r.id)?sel.filter(x=>x!==r.id):[...sel,r.id])}/></td>{cols.map(c=><td key={c.key}>{value(r,c)||'—'}</td>)}{onOpen&&<td><button onClick={()=>onOpen(r)}>Open</button></td>}</tr>)}</tbody></table></div>{!list.length&&<p className="empty">No matching {title.toLowerCase()}.</p>}<footer><button disabled={!at} onClick={()=>setPage(at-1)}>Previous</button> {at+1} / {pages} <button disabled={at+1>=pages} onClick={()=>setPage(at+1)}>Next</button></footer></section>
}
export function useAction(){const [busy,setBusy]=useState(false),[message,setMessage]=useState('');async function run(fn:()=>Promise<unknown>,done:string){if(busy)return;setBusy(true);setMessage('');try{await fn();setMessage(done)}catch(e){setMessage(errorText(e))}finally{setBusy(false)}}return {busy,message,run}}
export function Drawer({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){return <dialog open className="drawer" aria-label={title} onKeyDown={e=>{if(e.key==='Escape')close()}}><header><h2>{title}</h2><button onClick={close}>Close</button></header>{children}</dialog>}
export const cols=(...keys:string[])=>keys.map(key=>({key,label:key.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())}));
export interface Context {data:Data;role:import('./core').Role;email:string;go:(p:import('./core').Page,id?:string)=>void;focus:string}
