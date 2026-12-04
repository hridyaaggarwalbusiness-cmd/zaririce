import {mediaURL} from './media';
import type {Data, Row} from './core';

export async function catalogue(products:Row[],rates:Data,profile:Data,options:Data,print:boolean){
 const {jsPDF}=await import('jspdf');
 const pdf=new jsPDF();
 const text=(value:string,x:number,y:number,width:number,size:number)=>{
  pdf.setFontSize(size);
  const lines=pdf.splitTextToSize(value||'',width);
  for(const line of lines){
   if(y>277){pdf.addPage();y=20}
   pdf.text(line,x,y);y+=size*.45;
  }
  return y+4;
 };
 async function picture(ref:string,y:number,height:number){
  if(!ref)return;
  const src=await mediaURL(ref);
  try{
   const response=await fetch(src,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error();
   const bitmap=await createImageBitmap(await response.blob());
   const shrink=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(bitmap.width*shrink));canvas.height=Math.max(1,Math.round(bitmap.height*shrink));
   const context=canvas.getContext('2d')!;context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
   const scale=Math.min(178/canvas.width,height/canvas.height);
   pdf.addImage(canvas.toDataURL('image/jpeg',.92),'JPEG',(210-canvas.width*scale)/2,y,canvas.width*scale,canvas.height*scale);
  }catch{throw Error('The catalogue image could not be loaded. Check its URL and whether it allows downloads.')}
  finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
 }
 const title=options.title||'ZARI product catalogue';
 pdf.setFillColor(25,63,46);pdf.rect(0,0,210,35,'F');
 pdf.setTextColor(255);pdf.setFont('times','bold');text(profile.brand||'ZARI',16,23,178,28);
 pdf.setTextColor(30,42,33);let y=text(title,16,56,178,23);
 pdf.setFont('helvetica','normal');y=text(profile.manufacturer||'',16,y+4,178,13);
 if(options.intro)y=text(options.intro,16,y+5,178,11);
 if(options.cover){if(y>155){pdf.addPage();y=20}await picture(options.cover,y,100);y+=108}
 text([profile.phone,profile.email,profile.address].filter(Boolean).join('\n'),16,y+8,178,10);
 for(const p of products){
  pdf.addPage();pdf.setFont('times','bold');text(p.name,16,24,178,22);
  await picture(p.image,41,95);
  pdf.setFont('helvetica','normal');let line=text(p.description||p.summary||'',16,148,178,12);
  line=text('Packaging: '+(p.sizes||[]).join(', '),16,line+3,178,11);
  if(options.prices)line=text(rates[p.id]?'INR '+rates[p.id]+' / kg':'Price on request',16,line,178,11);
  const specifications={Variety:p.variety,'Grain length':p.grainLength,'Cooked length':p.cookedLength,Elongation:p.elongation,'Broken percentage':p.brokenPercentage,Moisture:p.moisture,Aroma:p.aroma,Texture:p.texture,Processing:p.processing,Aging:p.aging};
  for(const [label,value] of Object.entries(specifications))if(value)line=text(label+': '+value,16,line,178,10);
 }
 if(print){pdf.autoPrint();const frame=document.createElement('iframe');frame.title='Printable product catalogue';frame.style.cssText='position:fixed;width:1px;height:1px;bottom:0';const src=URL.createObjectURL(pdf.output('blob'));frame.src=src;document.body.append(frame);setTimeout(()=>{frame.remove();URL.revokeObjectURL(src)},300000)}
 else pdf.save(title.replace(/[^a-z0-9-]+/gi,'-')+'.pdf');
}
