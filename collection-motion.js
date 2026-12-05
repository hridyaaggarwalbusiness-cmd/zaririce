// V3.2: additive collection-only motion. No changes to existing catalog actions.
(()=>{
const section=document.getElementById('collection'), grid=document.getElementById('productGrid');
if(!section||!grid)return;
const src=window.ZARI_EMBEDDED_ASSETS?.['curtain.webp']||'assets/curtain.webp';
const layer=document.createElement('div');layer.className='zari-curtain';layer.setAttribute('aria-hidden','true');
for(const side of ['left','right']){const panel=document.createElement('div');panel.className='zari-curtain-panel '+side;const photo=document.createElement('img');photo.dataset.slot='collection-curtain';photo.dataset.original=src;photo.src=window.ZariPhotoSources?.[src]||src;photo.alt='';panel.append(photo);layer.append(panel)}
section.append(layer);
const media=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,active=null;
function disabled(){return media.matches||document.body.classList.contains('reduce-motion')}
function render(){frame=0;const r=section.getBoundingClientRect(),h=innerHeight,nav=document.getElementById('nav')?.offsetHeight||0;const start=h*.94,end=nav+h*.12;const p=Math.max(0,Math.min(1,(start-r.top)/Math.max(1,start-end)));const e=p*p*(3-2*p);layer.style.setProperty('--open',e);layer.style.setProperty('--travel',`${e*112}%`);layer.style.setProperty('--gather',1-e*.27);layer.style.visibility=disabled()||p>=.999||r.bottom<=0?'hidden':'visible';}
function update(){if(!frame)frame=requestAnimationFrame(render)}
addEventListener('scroll',update,{passive:true});addEventListener('resize',update,{passive:true});media.addEventListener?.('change',update);new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});
const tones={royal:'#285e40',signature:'#74313f',pearl:'#b7a071',classic:'#304966'};
function activate(card){if(disabled())card=null;if(active===card)return;active=card;grid.classList.toggle('zari-perspective',!!card);for(const c of grid.querySelectorAll('.product-card')){c.classList.toggle('zari-front',c===card);if(c!==card){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}}if(card){const id=card.querySelector('[data-product]')?.dataset.product;grid.style.setProperty('--zari-tone',tones[id]||'#285e40')}}
grid.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const card=e.target.closest('.product-card');if(card)activate(card)});
grid.addEventListener('pointermove',e=>{if(disabled()||e.pointerType==='touch')return;const card=e.target.closest('.product-card');if(!card)return;activate(card);const r=card.getBoundingClientRect();card.style.setProperty('--ry',`${((e.clientX-r.left)/r.width-.5)*7}deg`);card.style.setProperty('--rx',`${(.5-(e.clientY-r.top)/r.height)*5}deg`)});
grid.addEventListener('pointerleave',()=>{if(!grid.contains(document.activeElement))activate(null);else activate(document.activeElement.closest('.product-card'))});
grid.addEventListener('focusin',e=>activate(e.target.closest('.product-card')));grid.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(!grid.contains(document.activeElement)&&!grid.matches(':hover'))activate(null)}));
new MutationObserver(()=>{if(active&&!grid.contains(active))activate(null)}).observe(grid,{childList:true});
// Touch users still receive the existing product details, with a short entrance reveal.
update();
})();
