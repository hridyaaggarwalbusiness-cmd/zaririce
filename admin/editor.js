(() => {
  const editor=el('editor'), picker=el('replacement'), frame=el('preview');
  const publish=el('publish-images'), status=el('edit-status');
  let manifest={}, drafts=new Map(), resolved={}, etag, timer, layer, selected;
  let icons=true, busy=false, ticket=0, generation=0;
  const pins=new Map();
  const describe=e=>e.alt || e.dataset.slot.replaceAll('-',' ');
  function state(){
    publish.disabled=busy || !drafts.size;
    status.textContent=drafts.size ? drafts.size+' unpublished change'+(drafts.size===1?'':'s') : 'Published view';
  }
  function draw(){
    const images={...resolved};
    for(const [slot,change] of drafts) images[slot]=change.url;
    frame.contentWindow.ZariImages.replace(images);
    state();
  }
  function updatePins(){
    const doc=frame.contentDocument;
    if(!doc || !layer)return;
    if(el('desk').hidden){closeEditor(true);return;}
    const modal=doc.querySelector('dialog[open]');
    const parent=modal || doc.body;
    if(layer.parentElement!==parent){parent.append(layer);if(layer.showPopover)layer.showPopover();}
    layer.style.display=icons?'block':'none';
    if(!icons)return;
    const visible=new Set();
    for(const element of parent.querySelectorAll('[data-slot]')){
      const style=frame.contentWindow.getComputedStyle(element);
      if(style.visibility==='hidden' || Number(style.opacity)<.1 || (element.matches('.cx-shot')&&!element.matches('.active')))continue;
      const r=element.getBoundingClientRect();
      let left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(doc.documentElement.clientWidth,r.right),bottom=Math.min(frame.clientHeight,r.bottom);
      // Respect scroll tracks and clipped panels without changing their markup.
      for(let a=element.parentElement;a && a!==doc.body;a=a.parentElement){
        const s=frame.contentWindow.getComputedStyle(a);
        if(s.visibility==='hidden'||Number(s.opacity)<.1){right=left;break;}
        if(/hidden|clip|auto|scroll/.test(s.overflowX+s.overflowY)){
          const box=a.getBoundingClientRect();
          left=Math.max(left,box.left);right=Math.min(right,box.right);top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);
        }
      }
      if(right-left<24 || bottom-top<24)continue;
      visible.add(element);
      let button=pins.get(element);
      if(!button){
        button=doc.createElement('button');button.type='button';button.textContent='✎';
        button.style.cssText='position:absolute;pointer-events:auto;border:2px solid white;border-radius:50%;width:36px;height:36px;background:#194a36;color:white;font: bold 21px/1 sans-serif;box-shadow:0 2px 8px #0007;cursor:pointer;padding:0';
        button.onclick=()=>choose(element);pins.set(element,button);layer.append(button);
      }
      button.setAttribute('aria-label','Edit image: '+describe(element));button.title=button.getAttribute('aria-label');
      button.style.left=Math.max(left,right-42)+'px';button.style.top=Math.min(top+6,bottom-34)+'px';
    }
    for(const [element,button] of pins)if(!visible.has(element)){button.remove();pins.delete(element);}
  }
  function choose(element){
    if(busy)return;
    selected={slot:element.dataset.slot,original:new URL(element.dataset.original,frame.contentDocument.baseURI).href};
    el('placement').textContent=describe(element);
    el('replacement-form').reset();el('image-feedback').textContent='';
    el('candidate').src=drafts.get(selected.slot)?.url || resolved[selected.slot] || selected.original;
    picker.showModal();
  }
  async function upload(file){
    if(!file || !['image/jpeg','image/png','image/webp','image/avif'].includes(file.type))throw Error('Choose a JPEG, PNG, WebP or AVIF image.');
    if(file.size>24*1024*1024)throw Error('Choose an image smaller than 24 MB.');
    const bitmap=await createImageBitmap(file);
    try{
      const scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      for(const quality of [.88,.74,.55,.35]){
        const url=canvas.toDataURL('image/webp',quality);
        if(url.startsWith('data:image/webp;base64,') && url.length<1500000){
          const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url));
          const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
          return {value:'upload:'+hash,url};
        }
      }
      throw Error('Try a smaller image.');
    }finally{bitmap.close();}
  }
  let candidate=null;
  async function inspect(){
    const id=++ticket;candidate=null;el('image-feedback').textContent='Checking image…';
    try{
      const file=el('image-file').files[0];let change;
      if(file)change=await upload(file);
      else{
        const link=new URL(el('image-link').value.trim());
        if(link.protocol!=='https:' || link.username || link.password || link.href.length>4096)throw Error('Use a direct HTTPS image link.');
        const img=new Image();img.referrerPolicy='no-referrer';img.src=link.href;
        await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Image timed out.')),15000))]);
        change={value:link.href,url:link.href};
      }
      if(id!==ticket)return;
      candidate=change;el('candidate').src=change.url;el('image-feedback').textContent='Ready to preview.';
    }catch{if(id===ticket)el('image-feedback').textContent='Use a direct HTTPS image link or choose a smaller JPEG, PNG, WebP or AVIF photo.';}
  }
  el('image-file').onchange=()=>{el('image-link').value='';inspect();};
  el('image-link').oninput=()=>{ticket++;candidate=null;el('image-file').value='';el('image-feedback').textContent='';};
  el('image-link').onchange=()=>{if(el('image-link').value)inspect();};
  picker.onclose=()=>{ticket++;candidate=null;};
  el('replacement-form').onsubmit=async e=>{
    e.preventDefault();if(!candidate)await inspect();if(!candidate || !picker.open)return;
    drafts.set(selected.slot,candidate);picker.close();draw();
  };
  el('restore-image').onclick=()=>{
    if(manifest[selected.slot])drafts.set(selected.slot,{value:null,url:null});else drafts.delete(selected.slot);
    picker.close();draw();
  };
  el('cancel-image').onclick=()=>picker.close();
  el('toggle-pins').onclick=()=>{icons=!icons;el('toggle-pins').setAttribute('aria-pressed',String(icons));updatePins();};
  function closeEditor(force=false){
    if(!force && (busy || (drafts.size && !confirm('Discard unpublished image changes?'))))return;
    generation++;clearInterval(timer);pins.clear();layer=null;drafts.clear();frame.onload=null;frame.removeAttribute('src');
    if(picker.open)picker.close();editor.close();
  }
  el('exit-editor').onclick=()=>closeEditor();editor.oncancel=e=>{e.preventDefault();closeEditor();};
  el('open-editor').onclick=async()=>{
    if(!auth.currentUser || el('desk').hidden)return;
    const run=++generation;
    drafts=new Map();resolved={};pins.clear();icons=true;el('toggle-pins').setAttribute('aria-pressed','true');
    editor.showModal();publish.disabled=true;status.textContent='Loading storefront…';
    try{
      const res=await fetch(ZariBusiness.imagesURL,{cache:'no-store',headers:{'X-Firebase-ETag':'true'}});
      if(!res.ok)throw Error('Could not load published images.');
      manifest=await res.json() || {};etag=res.headers.get('etag');
      if(run!==generation)return;
      frame.onload=async()=>{
        if(run!==generation)return;
        const runtime=frame.contentWindow.ZariImages;if(!runtime)return;
        await runtime.ready;
        const entries=await Promise.all(Object.entries(manifest).map(async ([k,v])=>[k,await runtime.resolve(v).catch(()=>null)]));
        if(run!==generation)return;
        resolved=Object.fromEntries(entries);draw();
        const doc=frame.contentDocument;
        doc.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();status.textContent='Forms are disabled in the preview.';},true);
        doc.addEventListener('click',e=>{if(e.target.closest('#leadBtn')){e.preventDefault();e.stopImmediatePropagation();}},true);
        layer=doc.createElement('div');if(layer.showPopover)layer.setAttribute('popover','manual');
        layer.style.cssText='position:fixed;inset:0;margin:0;width:100%;height:100%;background:transparent;border:0;padding:0;pointer-events:none;overflow:visible;z-index:2147483647';
        updatePins();timer=setInterval(updatePins,140);
      };
      frame.src='preview/';
    }catch(e){status.textContent=e.message;}
  };
  publish.onclick=async()=>{
    if(busy || !drafts.size || !etag)return;
    busy=true;publish.disabled=true;status.textContent='Publishing…';
    try{
      const idToken=await token(),next={...manifest};
      for(const [slot,change] of drafts){
        if(change.value?.startsWith('upload:'))await ZariBusiness.write('photos/'+change.value.slice(7),change.url,idToken);
        if(change.value)next[slot]=change.value;else delete next[slot];
      }
      const url=new URL(ZariBusiness.imagesURL);url.searchParams.set('auth',idToken);
      const res=await fetch(url,{method:'PUT',headers:{'if-match':etag},body:JSON.stringify(Object.keys(next).length?next:null)});
      if(!res.ok)throw Error(res.status===412?'The published images changed. Close and reopen the editor to review them.':'Publishing failed. Your preview is still available.');
      for(const [slot,change] of drafts)resolved[slot]=change.url;
      manifest=next;etag=res.headers.get('etag');drafts.clear();state();status.textContent='Published to the storefront.';
      if(!etag){status.textContent+=' Reopen to edit again.';}
    }catch(e){status.textContent=e.message;}finally{busy=false;publish.disabled=!drafts.size || !etag;}
  };
})();
