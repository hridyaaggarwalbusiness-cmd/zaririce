// Decoder for the bundled 512 x 288, 30 fps, single-chunk starter film only.
// No network requests, user-supplied media or arbitrary MP4s are parsed here.
self.onmessage=async ({data:{bytes,width,step}})=>{
  let decoder;
  try{
    if(bytes.byteLength!==831694)throw Error('Unexpected film');
    const data=new DataView(bytes),u=i=>data.getUint32(i);
    const header=new TextDecoder('latin1').decode(bytes.slice(0,2867));
    const box=name=>{const i=header.indexOf(name);if(i<4)throw Error(name);return i};
    const sizes=box('stsz'),keys=box('stss'),offsets=box('stco'),avc=box('avcC');
    if(u(sizes+8)!==0 || u(sizes+12)!==452 || u(offsets+8)!==1 || u(keys+8)>452)throw Error('Unsupported layout');
    const description=new Uint8Array(bytes,avc+4,u(avc-4)-8);
    const codec='avc1.'+Array.from(description.slice(1,4),b=>b.toString(16).padStart(2,'0')).join('');
    const sync=new Set();
    for(let k=0;k<u(keys+8);k++)sync.add(u(keys+12+4*k)-1);
    const height=width*9/16;
    const canvas=new OffscreenCanvas(width,height);
    const pen=canvas.getContext('2d',{alpha:false});
    if(!pen)throw Error('Canvas unavailable');
    decoder=new VideoDecoder({
      error:()=>self.postMessage({failed:true}),
      output:frame=>{
        try{
          const n=Math.round(frame.timestamp*30/1e6);
          if(n%step===0){
            pen.drawImage(frame,0,0,width,height);
            const image=canvas.transferToImageBitmap();
            self.postMessage({n,image},[image]);
          }
        }finally{frame.close()}
      }
    });
    decoder.configure({codec,description,hardwareAcceleration:'prefer-software'});
    let offset=u(offsets+12);
    for(let i=0;i<452;i++){
      const size=u(sizes+16+i*4);
      if(decoder.decodeQueueSize>12)await new Promise(resolve=>decoder.addEventListener('dequeue',resolve,{once:true}));
      decoder.decode(new EncodedVideoChunk({type:sync.has(i)?'key':'delta',timestamp:Math.round(i*1e6/30),data:new Uint8Array(bytes,offset,size)}));
      offset+=size;
    }
    await decoder.flush();
    self.postMessage({done:true});
  }catch{self.postMessage({failed:true})}
  finally{if(decoder && decoder.state!=='closed')decoder.close()}
};
