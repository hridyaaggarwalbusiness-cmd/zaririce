// V3.2: additive collection-only motion. No changes to existing catalog actions.
(()=>{
const section=document.getElementById('collection'), grid=document.getElementById('productGrid');
if(!section||!grid)return;
const src=window.ZARI_EMBEDDED_ASSETS?.['curtain.webp']||'assets/curtain.webp';
const layer=document.createElement('div');layer.className='zari-curtain';layer.setAttribute('aria-hidden','true');
for(const side of ['left','right']){const panel=document.createElement('div');panel.className='zari-curtain-panel '+side;const photo=document.createElement('img');photo.loading='lazy';photo.dataset.slot='collection-curtain';photo.dataset.original=src;photo.src=window.ZariPhotoSources?.[src]||src;photo.alt='';panel.append(photo);layer.append(panel)}
section.append(layer);
const media=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,active=null;
function disabled(){return media.matches||document.body.classList.contains('reduce-motion')}
function render(){frame=0;handoff();if(section.classList.contains("pack-entry"))return;const r=section.getBoundingClientRect(),h=innerHeight,nav=document.getElementById('nav')?.offsetHeight||0;const start=h*.94,end=nav+h*.12;const p=Math.max(0,Math.min(1,(start-r.top)/Math.max(1,start-end)));const e=p*p*(3-2*p);layer.style.setProperty('--open',e);layer.style.setProperty('--travel',`${e*112}%`);layer.style.setProperty('--gather',1-e*.27);layer.style.visibility=disabled()||p>=.999||r.bottom<=0?'hidden':'visible';}
function update(){if(!frame)frame=requestAnimationFrame(render)}
addEventListener('scroll',update,{passive:true});addEventListener('resize',update,{passive:true});media.addEventListener?.('change',update);new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});
const tones={royal:'#285e40',signature:'#74313f',pearl:'#b7a071',classic:'#304966'};
function activate(card){if(disabled()||section.classList.contains("pack-entry"))card=null;if(active===card)return;active=card;grid.classList.toggle('zari-perspective',!!card);for(const c of grid.querySelectorAll('.product-card')){c.classList.toggle('zari-front',c===card);if(c!==card){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}}if(card){const id=card.querySelector('[data-product]')?.dataset.product;grid.style.setProperty('--zari-tone',tones[id]||'#285e40')}}
grid.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const card=e.target.closest('.product-card');if(card)activate(card)});
grid.addEventListener('pointermove',e=>{if(disabled()||e.pointerType==='touch')return;const card=e.target.closest('.product-card');if(!card)return;activate(card);const r=card.getBoundingClientRect();card.style.setProperty('--ry',`${((e.clientX-r.left)/r.width-.5)*7}deg`);card.style.setProperty('--rx',`${(.5-(e.clientY-r.top)/r.height)*5}deg`)});
grid.addEventListener('pointerleave',()=>{if(!grid.contains(document.activeElement))activate(null);else activate(document.activeElement.closest('.product-card'))});
grid.addEventListener('focusin',e=>activate(e.target.closest('.product-card')));grid.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(!grid.contains(document.activeElement)&&!grid.matches(':hover'))activate(null)}));
new MutationObserver(()=>{if(active&&!grid.contains(active))activate(null)}).observe(grid,{childList:true});
// Touch users still receive the existing product details, with a short entrance reveal.

// Final-frame handoff. Coordinates are film-space contours on a 1280 × 720
// master. The canvas uses the currently decoded rendition, including mobile.
function makeHandoff() {
  const film=document.getElementById('odyssey'), stage=document.getElementById('filmStage');
  let video=document.getElementById('filmVideo');const heading=section.querySelector('.section-heading');
  const tools=section.querySelector('.showroom-index');
  if (!film || !video || !window.ZariJourney || !window.ResizeObserver ||
      !window.Path2D || !CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)')) return ()=>{};
  // Bounds, silhouette, and visible height of each catalogue clip.
  const masked=CSS.supports('mask-image','linear-gradient(black,transparent)');
  const bags=[
    ['royal',192,75,230,355,.99,'M194 76L245 83 287 84 350 90 412 87 414 116 407 149 413 197 413 259 418 346 417 391 421 419 412 424 199 429 196 402 200 348 195 290 193 213 196 143 193 121Z'],
    ['signature',412,62,222,316,.90,'M413 68L505 64 584 66 633 63 632 93 623 116 621 156 625 184 614 184 616 232 623 277 621 301 623 373 618 377 420 377 430 358 424 349 421 316 419 234 420 169 414 113Z'],
    ['pearl',613,182,236,357,.91,'M614 184L652 183 748 191 834 189 838 229 833 265 841 298 839 322 841 393 844 469 848 524 844 531 631 538 626 520 624 423 624 328 621 300 625 278 617 234Z'],
    ['classic',846,141,217,326,.90,'M848 151L889 152 951 147 990 146 1026 142 1048 143 1050 177 1044 223 1051 265 1052 306 1057 380 1060 448 1062 459 1051 463 856 466 851 450 850 390 848 294 849 235 847 176Z']
  ];
  const mix=(a,b,p)=>a+(b-a)*p;
  function ease(a,b,x) {const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
  const move=(x,y,k=1)=>'translate3d('+x+'px,'+y+'px,0) scale('+k+')';
  let endDistance=Infinity;let items=[],layout,live=false,unavailable=false,decoded=false,revision=0;
  function stop() {
    if(!live)return;
    live=false;layout=null;
    film.parentNode.classList.remove('pack-bridge');
    film.style.removeProperty('--night');
    film.classList.remove('pack-exit');section.classList.remove('pack-entry');
    for(const e of [stage,heading,tools,...items.map(o=>o.art)]) {
      e.style.removeProperty('transform');e.style.removeProperty('opacity');
    }
    for(const {card,art,img,cut} of items) {
      card.style.removeProperty('--arrival');art.style.removeProperty('--arch');
      art.style.removeProperty('transform-origin');img.style.removeProperty('opacity');img.style.removeProperty('mask-image');cut?.remove();
    }
  }
  // Decode the collection as the visitor approaches the film, not during hero loading.
  let nearFilm = !('IntersectionObserver' in window);
  if(!nearFilm){
    const warm=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      nearFilm=true;warm.disconnect();prepare();
    },{rootMargin:'300px 0px'});
    warm.observe(film);warm.observe(grid);
  }
  function prepare(){
    if(!nearFilm)return;
    stop();endDistance=Infinity;items=[];decoded=false;unavailable=false;const ticket=++revision;
    if(disabled()||grid.children.length!==4)return;
    for(const [id,x,y,w,h,ratio,path] of bags){
      const art=grid.querySelector('.product-art[data-product="'+id+'"]'),img=art?.querySelector('img');
      const url='assets/quick/'+id+'.webp';
      if(!img || !(window.ZariImages.originalImage(img,url) || img.src.split('?')[0].endsWith('/'+id+'.webp')))return;
      items.push({art,img,card:art.closest('.product-card'),x,y,w,h,ratio,path});
    }
    Promise.all(items.map(({img})=>{img.loading='eager';return img.complete&&img.naturalWidth?Promise.resolve():img.decode().catch(()=>{if(!img.naturalWidth)throw Error('Image unavailable')})}))
      .then(()=>{if(ticket===revision){decoded=true;update()}}).catch(()=>{});
  }
  function capture() {
    if(items.every(o=>o.cut))return true;
    const still=window.ZariJourney.finalImage;
    const ready=still?.naturalWidth>0;
    if(!ready && (video.seeking||video.readyState<2||Math.abs(video.currentTime-video.duration)>.045))return false;
    try {
      // Sample the decoder once. The four masks share this one frame.
      const surface=document.createElement('canvas');
      surface.width=ready?still.naturalWidth:video.videoWidth;surface.height=ready?still.naturalHeight:video.videoHeight;
      surface.getContext('2d',{alpha:false}).drawImage(ready?still:video,0,0);
      const scale=surface.width/1280;
      for(const o of items){
        const c=document.createElement('canvas');
        c.width=Math.round(o.w*scale);c.height=Math.round(o.h*scale);
        c.setAttribute('aria-hidden','true');c.className='pack-cut';
        const ctx=c.getContext('2d');
        ctx.scale(c.width/o.w,c.height/o.h);ctx.translate(-o.x,-o.y);
        ctx.clip(new Path2D(o.path));ctx.drawImage(surface,0,0,1280,720);o.cut=c;
      }
      return true;
    }catch {unavailable=true;return false}
  }
  function measure(distance) {
    // Measure untransformed cards only at entry or on real layout changes.
    if(live)stop();
    activate(null);
    film.parentNode.classList.add('pack-bridge');section.classList.add('pack-entry');film.classList.add('pack-exit');live=true;
    const vr=video.getBoundingClientRect(),sr=stage.getBoundingClientRect();
    const scale=(getComputedStyle(video).objectFit==='cover'?Math.max:Math.min)(vr.width/1280,vr.height/720);
    const left=vr.left+(vr.width-1280*scale)/2, top=vr.top+distance+(vr.height-720*scale)/2;
    const nav=parseFloat(getComputedStyle(stage).top),H=sr.height,W=sr.width;
    const gr=grid.getBoundingClientRect(),head=heading.getBoundingClientRect();
    const gridY=gr.top+distance,span=gr.top-head.top;
    const single=Math.abs(items[0].art.getBoundingClientRect().left-items[1].art.getBoundingClientRect().left)<2;
    const finish=gridY-nav-Math.min(.16*H,125);
    endDistance=finish;layout={nav,H,W,gridY,span,finish,single,gapTools:tools.offsetTop-heading.offsetTop};
    for(const o of items){
      const r=o.img.getBoundingClientRect(),a=o.art.getBoundingClientRect();
      o.cx=r.left+r.width/2;o.cy=r.top+distance+r.height*o.ratio/2;
      o.rawHeight=r.height;o.height=r.height*o.ratio;o.width=a.width;
      o.sx=left+(o.x+o.w/2)*scale;o.sy=top+(o.y+o.h/2)*scale;
      o.sh=o.h*scale;
      o.origin=(o.cx-a.left)+'px '+(o.cy-distance-a.top)+'px';
    }
    layout.lineSize=Math.min(H*.32,...items.map(o=>o.height*W*.235/o.width));
    for(const o of items){
      o.art.style.transformOrigin=o.origin;
      const width=o.height*o.w/o.h;
      Object.assign(o.cut.style,{width:width+'px',height:o.height+'px',left:'calc(50% - '+width/2+'px)',top:'calc(50% - '+o.rawHeight/2+'px)'});
      o.art.append(o.cut);
    }
  }
  function render(){
    const distance=(layout?.nav??parseFloat(getComputedStyle(stage).top))-film.getBoundingClientRect().top-film.offsetHeight+stage.offsetHeight;
    if(distance>=endDistance && live)items.forEach(o=>o.card.classList.add('shown'));
    if(distance<=0 || distance>=endDistance || disabled() || !decoded || unavailable ||
        film.matches('.journey-watch,.journey-unavailable,.journey-reduced') || document.body.classList.contains('print-catalogue'))return stop();
    if(!live||!layout){
      if(grid.getBoundingClientRect().top<0)return stop();
      const state=window.ZariJourney.diagnostics();
      if(state.source==='local'||state.failed||(!state.ready && !window.ZariJourney.finalImage?.naturalWidth)||!capture())return;
      measure(distance);
    }
    const {nav,H,W,gridY,span,finish,single,gapTools}=layout;
    if(distance>=finish)return stop();
    // Nothing in this path reads layout after the first style write.
    const p=distance/finish,light=ease(0,.17,p),open=ease(.16,.48,p);
    stage.style.transform=move(0,Math.min(distance,H*.65));
    stage.style.opacity=1-light;
    film.style.setProperty('--night',1-light);
    // Make space above the packs for the real heading and filters.
    const natural=gridY-distance;
    const room=Math.min(span,H*.48);
    const headerScale=mix(room/span,1,ease(.69,1,p));
    const headerTop=mix(nav+H*.035,natural-span,ease(.64,.99,p));
    for(const e of [heading,tools]){
      e.style.opacity=ease(.425,.59,p);
      const gap=e===heading?0:gapTools;
      e.style.transform=move(0,headerTop-(natural-span)+gap*(headerScale-1),headerScale);
    }
    // Separate vertically before the centre two bags cross horizontally.
    // Then expand the arches around their own transform origins.
    const {lineSize}=layout;
    const lineY=nav+H*(.45+.265*ease(.28,.57,p));
    const split=ease(.485,.675,p),align=ease(.651,.825,p);
    const resize=lineSize>H*.211 ? ease(.49,.655,p) : ease(.65,.77,p);
    for(const [i,o] of items.entries()){
      const pair=i>1,sign=i%2?1:-1;

      const settle=ease((single?[.747,.759,.724,.719]:[.722,.736,.735,.742])[i],1,p);
      const lane=W*(.15+.233333*i);
      const rowY=nav+H*(pair ? .862 : .608);
      const rowX=single?W*(.26+.48*(i%2)):o.cx;
      let x=mix(o.sx,lane,open), y=mix(o.sy,lineY,open);
      y-=Math.sin(Math.PI*open)*H*[.028,.061,.018,.042][i];
      x=mix(x,rowX,align);y=mix(y,rowY,split);
      x=mix(x,o.cx,settle);y=mix(y,o.cy-distance,settle);
      const h=mix(mix(mix(o.sh,lineSize,open),Math.min(lineSize*1.72,H*.211),resize),o.height,settle);
      const tilt=sign*Math.sin(Math.PI*open)*6;
      o.art.style.transform=move(x-o.cx,y-o.cy+distance,h/o.height)+(open>0&&open<1?' perspective(1050px) rotateY('+tilt+'deg)':'');
      o.art.style.setProperty('--arch',ease(.35,.54,p));
      o.card.style.setProperty('--arrival',ease(.885+.013*i,1,p));
      // A soft moving boundary keeps the printed names from doubling up.
      // Only the brief artwork exchange needs a mask.
      const exchange=ease(.265+i*.007,.435+i*.007,p);
      const seam=exchange*132-16;
      o.img.style.opacity=masked ? (exchange>0 ? 1 : 0) : ease(.25,.36,p);
      o.img.style.maskImage=masked && exchange>0 && exchange<1
        ? 'linear-gradient(175deg,black '+(seam*o.ratio+2)+'%,transparent '+(seam*o.ratio+14)+'%)' : '';
      o.cut.style.maskImage=masked && exchange>0 && exchange<1
        ? 'linear-gradient(175deg,transparent '+(seam-9)+'%,black '+(seam+2)+'%)' : '';
      o.cut.style.transform='scaleX('+mix(1,[1.15,.96,.99,.99][i],ease(.20,.36,p))+')';
      o.cut.style.opacity=ease(0,.055,p)*(masked ? (exchange<1 ? 1 : 0) : 1-ease(.32,.418,p));
    }
  }
  const invalidate=()=>{endDistance=Infinity;layout=null;update()};
  window.addEventListener('resize',invalidate,{passive:true});
  const observer=new ResizeObserver(invalidate);
  for(const e of [stage,grid,heading,tools])observer.observe(e);
  new MutationObserver(records=>{if(records.some(r=>r.target===grid||r.type==='attributes'))prepare()}).observe(grid,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  media.addEventListener('change',prepare);
  new MutationObserver(()=>{if(disabled()||!decoded)prepare()}).observe(document.body,{attributes:true,attributeFilter:['class']});
  stage.addEventListener('journeyfinal',()=>{
    if(!live)for(const item of items)item.cut=null;
    update();
  });
  function finalFrame(){
    if(decoded && !unavailable && !disabled() && !film.classList.contains('journey-watch') &&
       video.duration-video.currentTime<.045){capture();update()}
  }
  function bindFilm(){

    video.addEventListener('seeked',finalFrame);
  }
  bindFilm();
  stage.addEventListener('journeyvideochange',()=>{
    video.removeEventListener('loadstart',prepare);
    video.removeEventListener('seeked',finalFrame);
    video=document.getElementById('filmVideo');
    bindFilm();
    if(!live){for(const item of items)item.cut=null;finalFrame();}
  });
  // Keyboard users must never focus an invisible button.
  section.addEventListener('focusin',e=>{
    if(live && e.target.matches(':focus-visible') && e.target.closest('.product-body'))stop();
  });
  prepare();
  return render;
}

const handoff=makeHandoff();
update();
})();
