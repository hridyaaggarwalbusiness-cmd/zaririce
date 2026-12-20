/* One continuous native HTML video. Scroll, loading and chapter presentation are independent. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const section = $('odyssey'), stage = $('filmStage');
  let video = $('filmVideo');
  const chapters = window.ZARI_DATA?.journey || [];
  if (!section || !stage || !video || !chapters.length) return;
  const clamp = p => Math.max(0, Math.min(1,p));
  const frame = 1/30;
  const assetBase = new URL('.', document.currentScript?.src || document.baseURI);
  const urls = {
    hd: new URL('assets/films/grain-hd-v3.mp4', assetBase).href,
    mobile: new URL('assets/films/grain-mobile-v3.mp4', assetBase).href,
    legacyHD: new URL(window.ZARI_DATA.masterFilm, assetBase).href,
    legacyMobile: new URL('assets/films/zari-grain-journey-mobile.mp4', assetBase).href,
    original: new URL('assets/films/zari-grain-journey-original.mp4', assetBase).href
  };
  for(const key of ['legacyHD','legacyMobile','original']){const u=new URL(urls[key]);u.searchParams.set('v','media-fix-2');urls[key]=u.href;}
  urls.compact=new URL('assets/films/grain-scrub-v1.mp4',assetBase).href;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motion.matches || document.body.classList.contains('reduce-motion');
  const lowData = () => navigator.connection?.saveData || /^(slow-2g|2g)$/.test(navigator.connection?.effectiveType || '');
  const preferSmall = () => lowData() || Math.min(innerWidth,innerHeight) < 600;
  let started=false, ready=false, failed=false, watching=false, target=0, presented=0, active=-1, percent=-1;
  let manual=null, raf=0, layoutRAF=0, callback=null, timer=null, source='hd', order=[], index=0, generation=0, localURL='', slowSeekTimer=null;
  const errors=[];
  const status = text => { if ($('filmStatus').textContent!==text) $('filmStatus').textContent=text; };
  const geometry = () => ({ top: parseFloat(getComputedStyle(stage).top)||0, range: Math.max(1,section.offsetHeight-stage.offsetHeight), rect:section.getBoundingClientRect() });

  const end = () => Math.max(0,video.duration-frame);
  const cancelTick = () => {cancelAnimationFrame(raf);raf=0;};
  function clearTimers(){clearTimeout(timer);clearTimeout(slowSeekTimer);timer=slowSeekTimer=null;}
  function cancelFrame(){if(callback!==null && video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(callback);callback=null;}
  function draw(p){
    const next=chapters.findIndex(c=>p*100>=c.from && p*100<c.to),i=next<0?chapters.length-1:next,n=Math.round(p*100);
    if(n!==percent || i!==active){percent=n;$('filmPct').textContent=String(n).padStart(2,'0')+'%';}
    if(i===active)return;active=i;const c=chapters[i];$('filmTag').textContent=c.tag;$('filmTitle').textContent=c.title;$('filmDescription').textContent=c.description;$('filmDetail').textContent=c.detail;
    const el=$('filmContent');el.classList.remove('swap');if(!reduced())requestAnimationFrame(()=>{if(active===i)el.classList.add('swap');});
  }
  function onFrame(time){
    if(failed || !Number.isFinite(time))return;
    if(showing() && Math.abs(time-painted*frame)>.002)return;
    presented=time;ready=true;clearTimeout(timer);timer=null;stage.classList.add('film-loaded');stage.classList.remove('film-failed');
    status(watching?'Film playback · Scroll on when ready':reduced()?'Watch the film':'Scroll to move through the film');
    draw(clamp(time/(Number.isFinite(video.duration)?Math.max(frame,end()):451*frame)));
  }
  function observe(){
    if(callback!==null || !video.requestVideoFrameCallback)return;
    const ticket=generation;
    const next=(_,meta)=>{if(ticket!==generation)return;callback=null;onFrame(meta.mediaTime);if(!failed)callback=video.requestVideoFrameCallback(next);};
    callback=video.requestVideoFrameCallback(next);
  }
  // Render from memory during movement. The native player takes over when
  // it has decoded the requested frame, and for playback and local imports.
  const surface=document.createElement('canvas');
  surface.id='journeySurface';surface.hidden=true;surface.setAttribute('aria-hidden','true');
  video.after(surface);
  const ctx=surface.getContext('2d',{alpha:false}),strip=new Image(),last=new Image();
  let painted=-1,wanted=-1,level='',resting=false,idle=0,cache=null,worker=null;
  let pendingCompact=null,compactURL='',recycle=0,starter=null;
  const showing=()=>!surface.hidden&&!watching&&!reduced()&&source!=='local';
  function clearSurface(){
    clearTimeout(idle);surface.hidden=true;wanted=painted=-1;level='';resting=false;
  }
  function paint(img,n,w,h,name,x=0,y=0){
    if(painted===n&&level===name)return;
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
    ctx.drawImage(img,x,y,w,h,0,0,w,h);
    painted=n;level=name;surface.hidden=false;onFrame(n*frame);
  }
  function renderSurface(){
    if(!ctx||wanted<0||watching||reduced()||source==='local'||failed)return;
    if(wanted===451&&last.naturalWidth){
      paint(last,451,last.naturalWidth,last.naturalHeight,'final');
      return;
    }
    if(cache){
      const {images,width,step}=cache;
      const n=Math.min(Math.floor(451/step),Math.round(wanted/step))*step;
      if(images.has(n)){paint(images.get(n),n,width,width*9/16,'cache');return}
    }
    if(strip.naturalWidth){
      const i=Math.round(wanted*79/451);
      paint(strip,Math.round(i*451/79),192,108,'strip',i%10*192,Math.floor(i/10)*108);
    }
  }
  function prepareSurface(){
    if(!ctx||reduced()||source==='local'||strip.src)return;
    strip.onload=()=>{if(!resting||video.readyState<2)renderSurface()};
    strip.onerror=()=>{if(strip.src.endsWith('.avif'))strip.src='assets/quick/story.webp'};
    strip.fetchPriority='high';strip.src='assets/quick/story.avif';
    last.onload=()=>{
      if(wanted===451){painted=-1;renderSurface()}
      stage.dispatchEvent(new Event('journeyfinal'));
    };
    last.src='data:image/webp;base64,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';
    const sharp=new Image();sharp.fetchPriority='low';
    sharp.onload=()=>{if(!section.classList.contains('pack-exit'))last.src=sharp.src};
    sharp.src='assets/quick/last.webp';
  }
  function releaseFrames(){
    clearTimeout(recycle);recycle=0;
    worker?.terminate();worker=null;
    cache?.images.forEach(img=>img.close());cache=null;
  }
  // Bound the number and size of decoded frames. The worker uses the same
  // bytes as the starter video. Older devices retain the native player.
  function buildCache(bytes){
    if(!window.Worker||!window.OffscreenCanvas||!window.VideoDecoder||!ctx||reduced())return;
    releaseFrames();
    const limited=navigator.deviceMemory<=2,width=limited?288:preferSmall()?368:512,step=limited?5:3;
    const images=new Map();
    try{
      const thread=worker=new Worker(new URL('assets/quick/frames.js',assetBase));
      cache={images,width,step};
      thread.onerror=()=>{if(thread===worker)releaseFrames()};
      thread.onmessage=({data})=>{
        if(thread!==worker){data.image?.close();return}
        if(data.failed){releaseFrames();return}
        if(data.done){thread.terminate();worker=null;return}
        images.set(data.n,data.image);
      };
      thread.postMessage({bytes,width,step},[bytes]);
    }catch{releaseFrames()}
  }
  function showNative(){
    if(!resting||!showing()||video.readyState<2||video.seeking||wanted===451||
       Math.abs(video.currentTime-desired())>frame*.55)return;
    surface.hidden=true;painted=-1;level='';onFrame(video.currentTime);
  }
  function scrollFrame(){
    if(!ctx||watching||reduced()||source==='local'||failed){clearSurface();return false}
    const n=Math.round(target*451);
    if(n===0&&wanted<0&&video.currentTime<frame)return false;
    if(n!==wanted){
      wanted=n;resting=false;clearTimeout(idle);
      idle=setTimeout(()=>{resting=true;tick(true);showNative()},130);
      renderSurface();
    }
    if(resting){showNative();return false}
    return showing();
  }
  async function loadSmall(ticket){
    const controller=pendingCompact=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),45000);
    try{
      const response=await fetch(urls.compact,{signal:controller.signal});
      if(!response.ok)throw Error('Compact film unavailable');
      const bytes=await response.arrayBuffer();
      if(ticket!==generation)return;
      starter=new Blob([bytes],{type:'video/mp4'});
      compactURL=URL.createObjectURL(starter);
      buildCache(bytes);
      video.src=compactURL;video.load();
    }catch{
      if(ticket===generation){video.src=urls.compact;video.load()}
    }finally{
      clearTimeout(deadline);
      if(pendingCompact===controller)pendingCompact=null;
    }
  }

  // The small track can be scrubbed while the higher-resolution copy downloads.
  // Keep one seek in flight, always using the newest scroll position on completion.
  let candidate=null, promotion=0, objectURL='', pending=null, upgrading=false;
  // Seek just inside the frame. Exact boundaries can round backward or trap the last seek in ended state.
  const desired=()=>Math.min(end(),Math.max(0,Math.round(target*end()/frame)*frame))+.004;
  function bufferedEnd(){
    const ranges=video.buffered;
    return ranges.length && ranges.start(0)<frame ? ranges.end(0) : 0;
  }
  function schedule(){if(!raf && started && !failed && !watching && !document.hidden)raf=requestAnimationFrame(tick);}
  function tick(settled=false){
    cancelTick();
    if(!started || failed || watching || document.hidden)return;
    if(settled!==true && scrollFrame())return;
    if(video.readyState<2 ||
       video.seeking || !Number.isFinite(video.duration))return;
    let t=desired();
    if(source==='compact' && video.networkState!==video.NETWORK_IDLE){
      const buffered=bufferedEnd();
      if(buffered<end()){
        // Leave a small decode margin. Progress will resume the seek when more bytes arrive.
        t=Math.min(t,Math.max(0,Math.floor((buffered-.12)/frame)*frame));
      }
    }
    if(Math.abs(t-video.currentTime)<frame*.45)return;
    try{video.currentTime=t;}catch(e){errors.push(String(e));status('Seeking interrupted · Watch film or continue scrolling');return;}
    // Never abandon a valid source because its decoder or connection is temporarily slow.
    clearTimeout(slowSeekTimer);slowSeekTimer=setTimeout(()=>{if(video.seeking && !document.hidden)status('Buffering film… You can continue scrolling');},1800);
  }
  function releaseUpgrade(){
    clearTimeout(promotion);
    pending?.abort();pending=null;
    if(candidate){candidate.removeAttribute('src');candidate.load();candidate=null;}
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL='';upgrading=false;
  }
  function queuePromotion(){
    if(!candidate)return;
    clearTimeout(promotion);promotion=setTimeout(promote,105);
  }
  function promote(){
    const next=candidate;
    if(!next || watching || document.hidden || next.readyState<2 || next.seeking ||
       section.classList.contains('pack-exit'))return;
    if(video.seeking){queuePromotion();return;}
    const t=desired();
    if(Math.abs(next.currentTime-t)>frame*.45){next.currentTime=t;return;}
    // Swap only at a decoded matching position, outside active scrolling.
    cancelTick();cancelFrame();clearTimers();++generation;
    const previous=video;
    listen(previous,false);
    next.onloadeddata=next.onseeked=next.onerror=null;
    video=next;candidate=null;index=1;source=order[index];
    previous.replaceWith(video);listen(video,true);frameReady();
    stage.dispatchEvent(new Event('journeyvideochange'));
    previous.removeAttribute('src');previous.load();
    if(compactURL){URL.revokeObjectURL(compactURL);compactURL='';}
  }
  async function upgrade(){
    if(lowData() || upgrading || source!=='compact' || !ready || !Number.isFinite(video.duration))return;
    if(bufferedEnd()<end() && video.networkState!==video.NETWORK_IDLE)return;
    upgrading=true;
    const ticket=generation;
    try{
      pending=new AbortController();
      const response=await fetch(urls[order[1]],{signal:pending.signal,priority:'low'});
      if(!response.ok)throw Error('Film download failed');
      const blob=await response.blob();
      if(ticket!==generation)return;
      pending=null;
      const next=candidate=video.cloneNode(false);
      next.muted=true;next.playsInline=true;next.preload='auto';next.controls=false;
      next.onloadeddata=next.onseeked=queuePromotion;
      next.onerror=()=>{if(candidate===next){releaseUpgrade();upgrading=true;}};
      objectURL=URL.createObjectURL(blob);next.src=objectURL;
    }catch{if(ticket===generation)pending=null; /* Keep the smaller track. */ }
  }
  function bufferChanged(){
    if(source==='compact'){schedule();void upgrade();}
  }
  function install(kind){
    clearSurface();releaseFrames();starter=null;
    pendingCompact?.abort();pendingCompact=null;
    if(compactURL){URL.revokeObjectURL(compactURL);compactURL='';}
    releaseUpgrade();clearTimers();cancelTick();cancelFrame();++generation;source=kind;ready=false;failed=false;
    stage.classList.remove('film-loaded','film-failed');$('filmRetry').hidden=true;$('filmStatus').title='';status('Preparing the film…');
    video.pause();video.preload='auto';video.muted=true;video.playsInline=true;
    const src=kind==='local'?localURL:urls[kind];
    // Reuse the parser-started transfer, even if its ready event already fired.
    const reuse=video.src===src && video.networkState!==0 && !video.error;
    prepareSurface();
    if(kind==='compact' && ctx && window.AbortController)void loadSmall(generation);
    else if(!reuse){video.src=src;video.load();}
    timer=setTimeout(()=>{if(!ready&&!failed)status('Still loading… Watch film or continue scrolling');},12000);
    if(reuse){observe();frameReady();}
  }
  function start(){if(started)return;started=true;order=preferSmall()?['mobile','legacyMobile','hd','original']:['hd','mobile','legacyHD','original'];
    if(!reduced() && location.protocol!=='file:' && window.fetch && URL.createObjectURL)order.unshift('compact');
    index=0;install(order[index]);}
  function terminal(reason){
    clearSurface();clearTimers();cancelTick();cancelFrame();failed=true;ready=false;stage.classList.add('film-failed');section.classList.add('journey-unavailable');
    $('filmRetry').hidden=false;status(location.protocol==='file:'?'Open ZARI.cmd for reliable video delivery.':'Film unavailable on this connection. Retry or continue scrolling.');$('filmStatus').title=errors.join(' | ');console.warn('[ZARI journey]',reason,errors);
  }
  async function inspectResponse(url){
    try {
      const response=await fetch(url,{headers:{Range:'bytes=0-63'},cache:'no-store'});
      const type=response.headers.get('content-type')||'';
      const reader=response.body?.getReader();
      if(!reader)return;
      const {value}=await reader.read();await reader.cancel();
      const signature=value?String.fromCharCode(...value.slice(4,8)):'';
      console.warn('[ZARI media delivery]',{url:response.url,status:response.status,type,range:response.headers.get('content-range'),signature});
    } catch(e){console.warn('[ZARI media delivery]',String(e));}
  }
  function onError(){
    if(!started||failed||!video.error)return;
    const reason=`${source}: media error ${video.error.code} ${video.error.message||''}`;errors.push(reason);
    if(source!=='local')void inspectResponse(urls[source]);
    if(source!=='local'&&++index<order.length){install(order[index]);return;}
    terminal(reason);
  }
  function frameReady(){
    if(!started||failed||video.readyState<2||video.seeking)return;
    onFrame(video.currentTime);observe();tick();showNative();void upgrade();
  }
  function update(){
    layoutRAF=0;const g=geometry(),p=clamp((g.top-g.rect.top)/g.range);const height=document.documentElement.scrollHeight-innerHeight;const bar=$('readingProgress');if(bar)bar.style.width=`${clamp(scrollY/Math.max(1,height))*100}%`;
    section.classList.toggle('journey-reduced',reduced());
    if(g.rect.top<innerHeight*1.45 && g.rect.bottom>-innerHeight && !reduced())start();
    if(window.IntersectionObserver && cache && !recycle && (g.rect.bottom < -innerHeight || g.rect.top > innerHeight*3)){
      recycle=setTimeout(()=>{
        releaseFrames();
        if(!starter)return;
        const copy=starter;
        const resume=new IntersectionObserver(entries=>{
          if(!entries.some(e=>e.isIntersecting))return;
          resume.disconnect();
          if(copy===starter && !cache)copy.arrayBuffer().then(b=>{if(copy===starter && !cache)buildCache(b)});
        },{rootMargin:'100% 0px'});
        resume.observe(section);
      },60000);
    }else if(recycle && g.rect.bottom >= -innerHeight && g.rect.top <= innerHeight*3){
      clearTimeout(recycle);recycle=0;
    }
    if(!watching&&!failed){
      target=reduced()?(manual??0):p;tick();
      if(candidate && target===0 && candidate.currentTime===0)promote();
      else queuePromotion();
    }
  }
  function refresh(){if(!layoutRAF)layoutRAF=requestAnimationFrame(update);}
  function goChapter(i){i=Math.max(0,Math.min(chapters.length-1,i));manual=chapters[i].from/100;start();if(watching){watching=false;video.pause();section.classList.remove('journey-watch');video.controls=false;$('filmWatch').textContent='Watch film';}target=manual;const g=geometry();if(!reduced()&&!failed)window.scrollTo({top:scrollY+g.rect.top-g.top+g.range*manual,behavior:'smooth'});schedule();refresh();}
  function reset(){
    if(localURL){URL.revokeObjectURL(localURL);localURL='';}watching=false;video.controls=false;section.classList.remove('journey-unavailable','journey-watch');$('filmWatch').textContent='Watch film';started=false;failed=false;errors.length=0;start();refresh();
  }
  async function watch(){
    if(failed){window.open(urls.original,'_blank','noopener,noreferrer');return;}
    if(watching){watching=false;video.pause();video.controls=false;section.classList.remove('journey-watch');$('filmWatch').textContent='Watch film';refresh();return;}
    start();watching=true;clearSurface();cancelTick();section.classList.add('journey-watch');video.controls=true;$('filmWatch').textContent='Return to scroll';
    try{
      if(pendingCompact && !video.getAttribute('src')){
        pendingCompact.abort();pendingCompact=null;
        ++generation;video.src=urls.compact;video.load();
      }
      if(Number.isFinite(video.duration) && !reduced() && Math.abs(video.currentTime-desired())>frame)video.currentTime=desired();
      await video.play();
    }catch(e){status('Use the video play control or retry');console.info('[ZARI journey] Playback not started',e.name);}
  }
  $('filmRetry').onclick=reset;$('filmWatch').onclick=watch;
  const events={
    loadeddata:frameReady,canplay:frameReady,progress:bufferChanged,suspend:bufferChanged,
    loadedmetadata(){observe();frameReady();},
    seeked(){clearTimeout(slowSeekTimer);slowSeekTimer=null;frameReady();},
    error:onError,
    timeupdate(){if(watching&&!video.requestVideoFrameCallback&&video.readyState>=2)onFrame(video.currentTime);}
  };
  function listen(el,enabled){
    for(const [type,handler] of Object.entries(events))el[enabled?'addEventListener':'removeEventListener'](type,handler);
  }
  listen(video,true);
  window.addEventListener('online',()=>{
    if(!started || watching || source==='local')return;
    if(failed){reset();return}
    if(!strip.naturalWidth && strip.complete){strip.removeAttribute('src');prepareSurface()}
    if(ready && source==='compact' && !candidate && !pending){upgrading=false;void upgrade()}
    refresh();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();else cancelTick();});window.addEventListener('scroll',refresh,{passive:true});window.addEventListener('resize',refresh,{passive:true});window.visualViewport?.addEventListener('resize',refresh,{passive:true});motion.addEventListener?.('change',refresh);
  if('IntersectionObserver' in window)new IntersectionObserver(refresh,{rootMargin:'150% 0px'}).observe(section);
  window.ZariJourney={finalImage:last,refresh,goChapter,reset,importFilm(file){if(localURL)URL.revokeObjectURL(localURL);localURL=URL.createObjectURL(file);started=true;watching=false;section.classList.remove('journey-unavailable','journey-watch');video.controls=false;order=['local'];index=0;install('local');refresh();},diagnostics(){return {surface:showing()?level:'native',cache:cache?.images.size,source,ready,failed,watching,target,presented,currentSrc:video.currentSrc,readyState:video.readyState,networkState:video.networkState,mediaError:video.error?.code||0,attempts:errors.slice()};}};
  draw(0);
  const hero=document.querySelector('#home .hero-art img');
  function warmFilm(){
    if(document.hidden||reduced()||started)return;
    prepareSurface();
    if(!lowData())start();
  }
  if(!hero||hero.complete)warmFilm();
  else for(const event of ['load','error'])hero.addEventListener(event,warmFilm,{once:true});
  refresh();
})();
