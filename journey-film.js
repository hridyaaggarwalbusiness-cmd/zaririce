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
    presented=time;ready=true;clearTimeout(timer);timer=null;stage.classList.add('film-loaded');stage.classList.remove('film-failed');
    status(watching?'Film playback · Scroll on when ready':reduced()?'Watch the film':'Scroll to move through the film');
    if(Number.isFinite(video.duration))draw(clamp(time/Math.max(frame,end())));
  }
  function observe(){
    if(callback!==null || !video.requestVideoFrameCallback)return;
    const ticket=generation;
    const next=(_,meta)=>{if(ticket!==generation)return;callback=null;onFrame(meta.mediaTime);if(!failed)callback=video.requestVideoFrameCallback(next);};
    callback=video.requestVideoFrameCallback(next);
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
  function tick(){
    cancelTick();
    if(!started || failed || watching || document.hidden || !ready || video.readyState<2 ||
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
  }
  async function upgrade(){
    if(upgrading || source!=='compact' || !ready || !Number.isFinite(video.duration))return;
    if(bufferedEnd()<end() && video.networkState!==video.NETWORK_IDLE)return;
    upgrading=true;
    const ticket=generation;
    try{
      pending=new AbortController();
      const response=await fetch(urls[order[1]],{signal:pending.signal});
      if(!response.ok)throw Error('Film download failed');
      const blob=await response.blob();
      if(ticket!==generation)return;
      pending=null;
      const next=candidate=video.cloneNode(false);
      next.muted=true;next.playsInline=true;next.preload='auto';next.controls=false;
      next.onloadeddata=next.onseeked=queuePromotion;
      next.onerror=()=>{if(candidate===next){releaseUpgrade();upgrading=true;}};
      objectURL=URL.createObjectURL(blob);next.src=objectURL;
    }catch{ /* The small track remains usable offline or when an upgrade fails. */ }
  }
  function bufferChanged(){
    if(source==='compact'){schedule();void upgrade();}
  }
  function install(kind){
    releaseUpgrade();clearTimers();cancelTick();cancelFrame();++generation;source=kind;ready=false;failed=false;
    stage.classList.remove('film-loaded','film-failed');$('filmRetry').hidden=true;$('filmStatus').title='';status('Preparing the film…');
    video.pause();video.preload='auto';video.muted=true;video.playsInline=true;
    const src=kind==='local'?localURL:urls[kind];
    // Reuse the parser-started transfer, even if its ready event already fired.
    const reuse=video.src===src && video.networkState!==0 && !video.error;
    if(!reuse){video.src=src;video.load();}
    timer=setTimeout(()=>{if(!ready&&!failed)status('Still loading… Watch film or continue scrolling');},12000);
    if(reuse){observe();frameReady();}
  }
  function start(){if(started)return;started=true;order=preferSmall()?['mobile','legacyMobile','hd','original']:['hd','mobile','legacyHD','original'];
    if(!lowData() && !reduced() && location.protocol!=='file:' && window.fetch && URL.createObjectURL)order.unshift('compact');
    index=0;install(order[index]);}
  function terminal(reason){
    clearTimers();cancelTick();cancelFrame();failed=true;ready=false;stage.classList.add('film-failed');section.classList.add('journey-unavailable');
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
    onFrame(video.currentTime);observe();tick();void upgrade();
  }
  function update(){
    layoutRAF=0;const g=geometry(),p=clamp((g.top-g.rect.top)/g.range);const height=document.documentElement.scrollHeight-innerHeight;const bar=$('readingProgress');if(bar)bar.style.width=`${clamp(scrollY/Math.max(1,height))*100}%`;
    section.classList.toggle('journey-reduced',reduced());
    if(g.rect.top<innerHeight*2 && g.rect.bottom>-innerHeight)start();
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
    start();watching=true;cancelTick();section.classList.add('journey-watch');video.controls=true;$('filmWatch').textContent='Return to scroll';
    try{await video.play();}catch(e){status('Use the video play control or retry');console.info('[ZARI journey] Playback not started',e.name);}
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
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();else cancelTick();});window.addEventListener('scroll',refresh,{passive:true});window.addEventListener('resize',refresh,{passive:true});window.visualViewport?.addEventListener('resize',refresh,{passive:true});motion.addEventListener?.('change',refresh);
  if('IntersectionObserver' in window)new IntersectionObserver(refresh,{rootMargin:'150% 0px'}).observe(section);
  window.ZariJourney={refresh,goChapter,reset,importFilm(file){if(localURL)URL.revokeObjectURL(localURL);localURL=URL.createObjectURL(file);started=true;watching=false;section.classList.remove('journey-unavailable','journey-watch');video.controls=false;order=['local'];index=0;install('local');refresh();},diagnostics(){return {source,ready,failed,watching,target,presented,currentSrc:video.currentSrc,readyState:video.readyState,networkState:video.networkState,mediaError:video.error?.code||0,attempts:errors.slice()};}};
  draw(0);
  if(video.hasAttribute('src'))start();
  refresh();
})();
