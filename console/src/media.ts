import {getFirestore,doc,getDoc,setDoc,updateDoc} from 'firebase/firestore';
import {services} from './core';
const MAX=8*1024*1024,CHUNK=480000;
export async function uploadFile(file:File){
 if(!file.size||file.size>MAX)throw Error('Choose a file up to 8 MiB.');
 const bytes=new Uint8Array(await file.arrayBuffer()),sig=Array.from(bytes.slice(0,4)).join(',');
 const ascii=(offset:number,n:number)=>String.fromCharCode(...bytes.slice(offset,offset+n));
 const mime=bytes[0]===255&&bytes[1]===216?'image/jpeg':sig==='137,80,78,71'?'image/png':ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP'?'image/webp':ascii(0,5)==='%PDF-'?'application/pdf':'';
 if(!mime)throw Error('Use JPEG, PNG, WebP or PDF.');
 let width=0,height=0;if(mime.startsWith('image/')){const bitmap=await createImageBitmap(file);width=bitmap.width;height=bitmap.height;bitmap.close();}
 const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const db=getFirestore((await services).auth.app),root=doc(db,'media',key),old=await getDoc(root);
 if(!old.exists())await setDoc(root,{name:file.name,mime,size:file.size,count:Math.ceil(bytes.length/CHUNK),width,height,published:false,created:Date.now()});
 for(let i=0;i<Math.ceil(bytes.length/CHUNK);i++){
  const ref=doc(root,'chunks',String(i));if(old.exists()&&(await getDoc(ref)).exists())continue;
  const bytesPart=bytes.subarray(i*CHUNK,(i+1)*CHUNK);let binary='';
  for(let j=0;j<bytesPart.length;j+=8192)binary+=String.fromCharCode(...bytesPart.subarray(j,j+8192));
  await setDoc(ref,{base64:btoa(binary)});
 }
 return 'media:'+key;
}
export async function publishFile(ref:string){if(ref?.startsWith('media:'))await updateDoc(doc(getFirestore((await services).auth.app),'media',ref.slice(6)),{published:true});}
export async function mediaURL(ref:string){
 if(!ref)return '';if(!ref.startsWith('media:'))return ref.startsWith('https://')?ref:'/preview/assets/'+encodeURIComponent(ref);
 const db=getFirestore((await services).auth.app),root=doc(db,'media',ref.slice(6)),m=(await getDoc(root)).data();if(!m)throw Error('File unavailable.');
 const chunks=await Promise.all(Array.from({length:m.count},async(_,i)=>Uint8Array.from(atob((await getDoc(doc(root,'chunks',String(i)))).data()!.base64),c=>c.charCodeAt(0))));
 return URL.createObjectURL(new Blob(chunks,{type:m.mime}));
}
