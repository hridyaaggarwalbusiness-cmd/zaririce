window.ZariCMS.ready.then(()=>{
'use strict';
const D=window.ZARI_DATA,$=id=>document.getElementById(id),assets='assets/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const assetUrl=name=>window.ZARI_EMBEDDED_ASSETS?.[name]||(/^(https:\/\/|blob:)/.test(name)?name:assets+name);
const img=(name,alt,extra='')=>`<img data-slot="view-${esc((alt+'-'+name).toLowerCase().replace(/[^a-z0-9]+/g,'-'))}" data-original="${esc(assetUrl(name))}" src="${esc(window.ZariPhotoSources?.[assetUrl(name)]||assetUrl(name))}" alt="${esc(alt)}" ${extra}>`;
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, filter='all',selected=new Set(),toastTimer,activeIndex=-1,lastClip=null,fullFilm=D.masterFilm,filmUrls=new Map(),wantedTime=0,rafPending=false,videoError=false;
const productsById=new Map(D.products.map(p=>[p.id,p]));
const dialog=$('dialog'),body=$('dialogBody'),video=$('filmVideo');

function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
function openDialog(content){body.innerHTML=content;const title=body.querySelector('h2');
  if(title){title.id='dialogTitle';dialog.setAttribute('aria-labelledby',title.id)}
  if(!dialog.open)dialog.showModal();
  else if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
  dialog.scrollTop=0}
function closeDialog(){if(dialog.open)dialog.close()}
$('closeDialog').onclick=closeDialog;dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}});
function motion(){document.body.classList.toggle('reduce-motion',reduced);$('motionBtn').textContent=reduced?'Enable motion':'Reduce motion';$('motionBtn').setAttribute('aria-pressed',String(reduced));requestUpdate()}
$('motionBtn').onclick=()=>{reduced=!reduced;motion()};motion();
$('menuToggle').onclick=()=>{const open=$('mainNav').classList.toggle('open');$('menuToggle').setAttribute('aria-expanded',String(open));if(open)$('mainNav').querySelector('a')?.focus()};$('mainNav').addEventListener('click',e=>{if(e.target.closest('a')){$('mainNav').classList.remove('open');$('menuToggle').setAttribute('aria-expanded','false')}});
const navSentinel=document.querySelector('.demo-strip');
new IntersectionObserver(([entry])=>$('nav').classList.toggle('compact',!entry.isIntersecting)).observe(navSentinel);
$('nav').addEventListener('keydown',event=>{
  if(event.key!=='Tab'||!$('mainNav').classList.contains('open'))return;
  const first=$('mainNav').querySelector('a'),last=$('menuToggle');
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
});
function dismissMenu(restoreFocus){
  if(!$('mainNav').classList.contains('open'))return;
  $('menuToggle').click();
  if(restoreFocus)$('menuToggle').focus();
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')dismissMenu(true);
  if(!dialog.open||!body.querySelector('.gallery-large'))return;
  const buttons=body.querySelectorAll('button[data-gallery],button[data-process]');
  if(event.key==='ArrowLeft')buttons[0]?.click();
  if(event.key==='ArrowRight')buttons[1]?.click();
});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#nav'))dismissMenu(false)});
$('nav').addEventListener('focusout',event=>{if(event.relatedTarget&&!$('nav').contains(event.relatedTarget))dismissMenu(false)});
let swipeStart;
body.addEventListener('touchstart',event=>{
  swipeStart=event.target.matches('.gallery-large')?event.changedTouches[0]:null;
},{passive:true});
body.addEventListener('touchend',event=>{
  if(!swipeStart)return;
  const dx=event.changedTouches[0].clientX-swipeStart.clientX;
  const dy=event.changedTouches[0].clientY-swipeStart.clientY;
  swipeStart=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)body.querySelectorAll('button[data-gallery],button[data-process]')[dx<0?1:0]?.click();
},{passive:true});
const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
for(const button of document.querySelectorAll('.hero-actions .gold,.campaign .gold')){
  button.addEventListener('pointermove',event=>{
    if(reduced||!finePointer.matches||event.pointerType==='touch')return;
    const bounds=button.getBoundingClientRect();
    button.style.setProperty('--arrow-x',((event.clientX-bounds.left)/bounds.width-.5)*5+'px');
    button.style.setProperty('--arrow-y',((event.clientY-bounds.top)/bounds.height-.5)*4+'px');
  });
  button.addEventListener('pointerleave',()=>{button.style.removeProperty('--arrow-x');button.style.removeProperty('--arrow-y')});
}
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('shown');observer.unobserve(e.target)}}),{threshold:.08});
function observeReveals(){document.querySelectorAll('.reveal:not(.shown)').forEach(e=>observer.observe(e))}
const sectionObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){document.querySelectorAll('#mainNav a').forEach(a=>a.setAttribute('aria-current',String(a.hash==='#'+e.target.id)))}}},{rootMargin:'-25% 0px -55% 0px'});document.querySelectorAll('#story,#odyssey,#collection,#craft,#taste').forEach(s=>sectionObserver.observe(s));
function productGrid(){const q=$('productSearch').value.trim().toLowerCase();const p=D.products.filter(p=>p.catalogue!==false&&(filter==='all'||p.kind===filter)&&[p.name,p.summary,p.use,p.label].join(' ').toLowerCase().includes(q));$('clearSearch').hidden=!$('productSearch').value;
  $('catalogueCount').textContent=p.length+' '+(p.length===1?'variety':'varieties');
  document.querySelectorAll('#productFilters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  $('productGrid').innerHTML=p.length?p.map(x=>`<article class="product-card reveal"><button class="product-art" data-product="${x.id}" aria-label="View ZARI ${esc(x.name)}"><span class="product-num">0${D.products.indexOf(x)+1} / ZARI</span>${img(x.image,'ZARI '+x.name+' concept packaging','loading="lazy" decoding="async"')}</button><div class="product-body"><small>${esc(x.label)}</small><h3>${esc(x.name)}</h3><p>${esc(x.summary)}</p><div class="product-actions"><button class="text-link dark" data-product="${x.id}">View details <span>↗</span></button><label class="compare-check" ${x.comparison===false?'hidden':''}><input type="checkbox" data-compare="${x.id}" ${selected.has(x.id)?'checked':''}> Compare</label></div></div></article>`).join(''):'<div class="empty-products"><p>No products match your search. Try another term.</p><button type="button" class="btn" data-reset-search>Reset filters</button></div>';observeReveals();compareBar()}
const selectedProducts=document.createElement('div');
selectedProducts.className='selected-products';
$('compareCount').after(selectedProducts);
function compareBar(){
  $('compareBar').hidden=selected.size===0;
  $('compareCount').textContent=selected.size+' selected';
  $('compareButton').disabled=selected.size<2;
  selectedProducts.replaceChildren();
  for(const id of selected){
    const name=productsById.get(id)?.name||id;
    const remove=document.createElement('button');
    remove.type='button';
    remove.innerHTML=img(productsById.get(id).image,'ZARI '+name+' concept packaging')+'<span>'+esc(name)+' ×</span>';
    remove.setAttribute('aria-label','Remove '+name+' from comparison');
    remove.onclick=()=>{selected.delete(id);productGrid();$('productGrid').querySelector('[data-compare="'+CSS.escape(id)+'"]')?.focus()};
    selectedProducts.append(remove);
  }
}
$('clearSearch').onclick=()=>{$('productSearch').value='';productGrid();$('productSearch').focus()};
$('productGrid').addEventListener('click',e=>{
  if(e.target.closest('[data-reset-search]')){
    $('productSearch').value='';$('productFilters').querySelector('[data-filter="all"]').click();$('productSearch').focus();
  }
});
$('productFilters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));productGrid()};$('productSearch').addEventListener('input',productGrid);
$('productGrid').addEventListener('change',e=>{if(!e.target.matches('[data-compare]'))return;const id=e.target.dataset.compare;if(e.target.checked)selected.add(id);else selected.delete(id);compareBar()});$('clearCompare').onclick=()=>{selected.clear();productGrid()};
$('compareButton').onclick=()=>{if(selected.size<2)return;const ps=[...selected].map(id=>productsById.get(id));openDialog(`<h2>Compare the collection</h2><p>Illustrative positioning and packaging options, not confirmed product specifications.</p><div class="table-wrap"><table><thead><tr><th>Concept<br>Packaging</th>${ps.map(p=>`<th scope="col">${img(p.image,p.name,'class="comparison-pack"')}<span>${esc(p.name)}</span></th>`).join('')}</tr></thead><tbody>${[['Suggested use',p=>esc(p.use)],['Concept sizes',p=>esc(p.sizes.join(', '))],['Art direction',p=>esc(p.tone)]].map(([label,fn])=>`<tr><th>${label}</th>${ps.map(p=>`<td>${fn(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)};
function showProduct(id){const p=productsById.get(id);if(!p)return;openDialog(`<div class="modal-product"><figure class="product-plate">${img(p.image,'Concept ZARI '+p.name)}</figure><div class="specification"><p class="eyebrow">${esc(p.label)}</p><h2>${esc(p.name)}</h2><p>${esc(p.description)}</p><dl class="spec-sheet"><div><dt>Suggested use</dt><dd>${esc(p.use)}</dd></div><div><dt>Concept sizes</dt><dd class="pack-list">${p.sizes.map(size=>`<span>${esc(size)}</span>`).join('')}</dd></div></dl><p class="small muted">Demonstration product; final availability and specifications require approval.</p><div class="modal-actions"><button class="btn forest-btn" data-inquiry="Wholesale" data-product-ref="${p.id}">Request quotation ↗</button><button class="btn" ${p.samples===false?'hidden':''} data-inquiry="Samples" data-product-ref="${p.id}">Request sample</button></div></div></div>`)}
$('processTrack').innerHTML=D.process.map((p,i)=>`<article class="process-card"><button class="process-view" data-process="${i}" aria-label="View ${esc(p.title)} photograph">${img(p.image,'Illustrative '+p.title,'decoding="async"')}</button><div><p class="eyebrow">0${i+1} / The process</p><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div></article>`).join('');
$('processPrev').onclick=()=>$('processTrack').scrollBy({left:-340,behavior:reduced?'instant':'smooth'});$('processNext').onclick=()=>$('processTrack').scrollBy({left:340,behavior:reduced?'instant':'smooth'});
$('qualityAccordion').innerHTML=D.quality.map((q,i)=>`<details ${i===0?'open':''}><summary>${esc(q.title)}</summary><p>${esc(q.text)}</p></details>`).join('');
$('recipeGrid').innerHTML=D.recipes.filter(r=>r.id!=='biryani').map(r=>`<article class="recipe-card reveal">${img(r.image,r.name+' inspiration','decoding="async"')}<div><span class="eyebrow">${esc(r.time)}</span><h3>${esc(r.name)}</h3><p>${esc(r.description)}</p><button class="text-link dark" data-recipe="${r.id}">View recipe ↗</button></div></article>`).join('');
function recipe(id){const r=D.recipes.find(r=>r.id===id);if(!r)return;openDialog(`<article class="recipe-spread"><header>${img(r.image,r.name+' illustrative photograph','style="max-height:240px;object-fit:cover;margin-bottom:18px"')}<p class="eyebrow">${esc(r.time)} / Recipe inspiration</p><h2>${esc(r.name)}</h2><p>${esc(r.description)}</p></header><div class="recipe-columns"><section><h3>Ingredients</h3><label>Servings <select id="servings">${[2,4,6,8].map(n=>`<option value="${n}" ${n===r.servings?'selected':''}>${n}</option>`).join('')}</select></label><ul id="ingredients"></ul></section><section><h3>Method</h3><ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></section></div><p>Use the cooking guidance for your actual rice variety.</p><div class="recipe-pairing">${productsById.has(r.product)?img(productsById.get(r.product).image,productsById.get(r.product).name):''}<div><strong>${esc(productsById.get(r.product)?.name)}</strong><button class="btn forest-btn" data-product="${r.product}">Explore suggested ZARI concept ↗</button></div></div></article>`);const draw=()=>{const n=+$('servings').value;$('ingredients').innerHTML=r.ingredients.map(([a,b,c])=>`<li><span>${esc(a)}</span><strong>${Number((b*n/r.servings).toFixed(2))} ${esc(c)}</strong></li>`).join('')};const servings=$('servings');
const stepButtons=[-1,1].map(direction=>{
  const button=document.createElement('button');
  button.type='button';button.className='serving-step';
  button.textContent=direction<0?'−':'+';
  button.setAttribute('aria-label',direction<0?'Fewer servings':'More servings');
  servings.insertAdjacentElement(direction<0?'beforebegin':'afterend',button);
  button.onclick=()=>{servings.selectedIndex+=direction;servings.dispatchEvent(new Event('change'))};
  return button;
});
servings.onchange=()=>{draw();stepButtons[0].disabled=servings.selectedIndex===0;stepButtons[1].disabled=servings.selectedIndex===servings.length-1};
servings.onchange()}
$('finderButtons').innerHTML=D.finder.map((dish,i)=>{
  const recipe=D.recipes.find(r=>r.product===dish.product);
  const photo=recipe?.image||'food-real.webp';
  return `<button data-find="${i}" aria-pressed="false">${img(photo,recipe?.name||dish.name,'loading="lazy"')}<span>${esc(dish.name)}</span><i aria-hidden="true">✓</i></button>`;
}).join('');
function find(i){
  const dish=D.finder[i],product=productsById.get(dish.product);
  const meal=D.recipes.find(r=>r.product===dish.product);
  if(!product)return;
  for(const button of $('finderButtons').children){
    const current=Number(button.dataset.find)===i;
    button.classList.toggle('active',current);button.setAttribute('aria-pressed',String(current));
  }
  $('finderResult').innerHTML=`<figure class="selected-meal">${img(meal?.image||'food-real.webp',meal?.name||dish.name)}<figcaption>${esc(dish.name)}</figcaption></figure><div class="rice-pairing">${img(product.image,'ZARI '+product.name+' concept packaging')}<div><strong>ZARI ${esc(product.name)}</strong><p>${esc(dish.reason)}</p><small>Illustrative recommendation</small></div><button class="btn" data-product="${esc(product.id)}">Discover concept ↗</button></div>`;
}
$('finderResult').setAttribute('aria-live','polite');
if(D.finder.length)find(0);
$('finderButtons').onclick=e=>{const b=e.target.closest('[data-find]');if(b)find(+b.dataset.find)};
$('galleryGrid').innerHTML=D.gallery.map(([file,name],i)=>`<button class="gallery-item reveal" data-gallery="${i}">${img(file,name+' — generated concept','decoding="async"')}<span>${esc(name)} <b>↗</b></span></button>`).join('');
function gallery(i,process=false){
  const entries=process?D.process:D.gallery;
  const [file,name]=process?[entries[i].image,entries[i].title]:entries[i];
  const attr=process?'data-process':'data-gallery';
  const caption=process?entries[i].text:'AI-generated demonstration imagery.';
  openDialog(`<article class="gallery-viewer"><p class="eyebrow">${i+1} / ${entries.length}</p><h2>${esc(name)}</h2>${img(file,name+' — concept image','class="gallery-large"')}<p class="small">${esc(caption)}</p><div class="modal-actions"><button class="btn" ${attr}="${(i+entries.length-1)%entries.length}">← Previous</button><button class="btn" ${attr}="${(i+1)%entries.length}">Next →</button></div></article>`);
}
const drawings={
  Wholesale:'<path d="m3 8 9-5 9 5v10l-9 4-9-4zM3 8l9 5 9-5M12 13v9"/>',
  Distribution:'<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  Samples:'<path d="M5 8h14l-1 13H6zM7 8V4h10v4M9 13h6"/>'
};
function partnerIcon(partner){
  const drawing=drawings[partner.name];
  return drawing?`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`:esc(partner.symbol);
}
$('partnerGrid').innerHTML=D.partners.map(p=>`<article class="partner-card reveal"><span class="partner-symbol">${partnerIcon(p)}</span><p class="eyebrow">Business / ZARI</p><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p><button class="text-link dark" data-inquiry="${p.name}">Express interest ↗</button></article>`).join('');
let inquirySource='Website';
function inquiry(type,product=''){openDialog(`<p class="eyebrow">Business inquiries</p><h2>${esc(type)}</h2><p>Share your requirements with the ZARI sales desk for pricing, samples or distribution.</p><form id="inquiryForm"><fieldset class="form-grid"><legend>Product requirements</legend><label>Inquiry type<select name="type">${['Wholesale','Distribution','Samples','General inquiry','Bulk purchase','Quotation request','Contact'].map(t=>`<option ${t===type?'selected':''}>${t}</option>`).join('')}</select></label><label>Product<select name="product"><option>Not specified</option>${D.products.map(p=>`<option ${p.id===product?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label></fieldset><fieldset class="form-grid"><legend>Contact details</legend><label>Your name<input required name="name" maxlength="100" placeholder="Your name" autocomplete="off"></label><label>Company<input name="company" maxlength="150" placeholder="Sample business" autocomplete="off"></label><label>Email<input required type="email" maxlength="254" name="email" placeholder="demo@example.com" autocomplete="off"></label><label>Business phone<input type="tel" name="phone" maxlength="40"></label><label>WhatsApp (optional)<input type="tel" name="whatsapp" maxlength="40"></label><label>Business type<input maxlength="100" name="businessType"></label><label>City<input maxlength="100" name="city"></label><label>State<input maxlength="100" name="state"></label><label>Country<input maxlength="100" name="country"></label><label>Region<input name="region" maxlength="150" placeholder="City / state" autocomplete="off"></label></fieldset><fieldset class="form-grid"><legend>Order details</legend><label>Estimated quantity<input name="quantity" maxlength="100" placeholder="e.g. 50 packs"></label><label>Preferred pack size<select name="pack"><option>Not sure</option><option>1 kg</option><option>5 kg</option><option>10 kg</option><option>25 kg</option></select></label><label class="full">Message<textarea name="message" maxlength="1500" placeholder="Tell us about your requirements."></textarea></label><label class="full checkbox-row"><input type="checkbox" required> I agree that ZARI may use these details to respond to my inquiry.</label></fieldset><p class="delivery-status" role="status"></p><div class="modal-actions"><button class="btn forest-btn" type="submit">Send inquiry ↗</button></div></form>`);const id = crypto.randomUUID();
  const inquiryForm=$('inquiryForm');
  const stages=Array.from(inquiryForm.querySelectorAll('fieldset'));
  const review=document.createElement('fieldset');
  review.className='form-grid order-review';
  review.innerHTML='<legend>Review inquiry</legend><dl></dl>';
  inquiryForm.querySelector('.delivery-status').before(review);
  stages.push(review);
  const controls=inquiryForm.querySelector('.modal-actions'),send=controls.querySelector('[type=submit]');
  const previous=document.createElement('button'),next=document.createElement('button'),progress=document.createElement('p');
  progress.className='inquiry-progress';progress.setAttribute('role','status');
  inquiryForm.prepend(progress);
  for(const button of [previous,next]){button.type='button';button.className='btn';controls.insertBefore(button,send)}
  previous.textContent='Back';next.textContent='Continue →';
  let stage=0;
  function showStage(index,focus=true){
    stage=index;
    stages.forEach((panel,i)=>panel.hidden=i!==stage);
    const title=stages[stage].querySelector('legend');
    progress.textContent=(stage+1)+' / '+stages.length+' · '+title.textContent;
    progress.style.setProperty('--completion',(stage+1)/stages.length*100+'%');
    previous.hidden=stage===0;next.hidden=stage===stages.length-1;send.hidden=!next.hidden;
    if(!send.hidden){
      const values=Array.from(inquiryForm.elements).filter(el=>el.name&&el.value.trim());
      review.querySelector('dl').innerHTML=values.map(el=>'<div><dt>'+esc(el.labels?.[0]?.firstChild?.textContent||el.name)+'</dt><dd>'+esc(el.value)+'</dd></div>').join('');
    }
    if(focus){title.tabIndex=-1;title.focus();dialog.scrollTop=0}
  }
  function advance(){
    for(const field of stages[stage].elements){if(!field.reportValidity())return}
    showStage(Math.min(stage+1,stages.length-1));
  }
  previous.onclick=()=>showStage(stage-1);next.onclick=advance;
  inquiryForm.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.tagName==='INPUT'&&stage<stages.length-1){e.preventDefault();advance()}
  });
  showStage(0,false);
  function updateError(field){
    if(!field.labels?.length)return;
    const label=field.labels[0];
    let error=label.querySelector('.field-error');
    if(field.validity.valid){error?.remove();field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');return}
    if(!error){error=document.createElement('small');error.className='field-error';error.id='error-'+(field.name||'consent');label.append(error)}
    error.textContent=field.validationMessage;field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',error.id);
  }
  inquiryForm.addEventListener('invalid',e=>updateError(e.target),true);
  inquiryForm.addEventListener('input',e=>{if(e.target.hasAttribute('aria-invalid'))updateError(e.target)});
  $('inquiryForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if(stage!==stages.length-1){advance();return}
    const button = form.querySelector('[type=submit]');
    if(button.disabled)return;
    form.setAttribute('aria-busy','true');
    form.querySelector('.delivery-status').textContent='';
    button.disabled = true;previous.disabled=true;
    button.textContent = 'Sending…';
    try {
      await ZariBusiness.submitInquiry(id, {
        ...Object.fromEntries(new FormData(form)), reference:id,source:inquirySource,campaign:(new URLSearchParams(location.search).get('utm_source')||'').slice(0,150),stage:'New', createdAt:{'.sv':'timestamp'}
      });
      if (form.isConnected) openDialog('<h2>Inquiry received</h2><p>The ZARI sales desk has received your requirements.</p><button class="btn forest-btn" data-close>Return to ZARI</button>');
    } catch {
      form.removeAttribute('aria-busy');form.querySelector('.delivery-status').textContent='Delivery could not be confirmed. Wait a minute before trying again.';
      button.disabled = false;previous.disabled=false;
      button.textContent = 'Send inquiry ↗';
    }
  };
}
$('leadBtn').onclick=()=>location.assign('https://zari-rice-admin.web.app');$('catalogueBtn').onclick=()=>{filter='all';$('productSearch').value='';productGrid();document.body.classList.add('print-catalogue');window.print()};window.addEventListener('afterprint',()=>document.body.classList.remove('print-catalogue'));
// Film engine: scroll maps to time in a supplied real clip. No synthetic 3D or image wobble.
function journeyProgress(){const section=$('odyssey'),stage=$('filmStage'),nav=$('nav').offsetHeight,range=section.offsetHeight-stage.offsetHeight;return Math.max(0,Math.min(1,(nav-section.getBoundingClientRect().top)/Math.max(1,range)))}
function seek(){if(!lastClip||videoError||!Number.isFinite(video.duration)||video.duration<=0||video.readyState<1)return;const t=Math.min(Math.max(0,wantedTime*video.duration),Math.max(0,video.duration-.025));if(!video.seeking&&Math.abs(video.currentTime-t)>.025){try{video.currentTime=t}catch(e){}}}
function setMode(index,p){const s=D.journey[index],src=fullFilm||filmUrls.get(s.id)||s.src;wantedTime=fullFilm?p:Math.max(0,Math.min(1,(p*100-s.from)/(s.to-s.from)));if(src!==lastClip){lastClip=src;videoError=false;video.classList.remove('visible');video.pause();if(src){video.src=src;video.load()}else{video.removeAttribute('src');video.load()}}if(src&&!videoError){$('filmStatus').textContent='SCROLL-CONTROLLED FILM';seek()}else $('filmStatus').textContent=src&&videoError?'FILM UNAVAILABLE · STORYBOARD':'PHOTOGRAPHIC STORYBOARD';$('journeyModeText').textContent=fullFilm?'Full film loaded · scroll to scrub':(filmUrls.size||D.journey.some(s=>s.src))?'Film + storyboard · missing clips use photographs':'Photographic storyboard · film assets pending'}
function update(){rafPending=false;const h=document.documentElement.scrollHeight-innerHeight;$('readingProgress').style.width=(Math.max(0,Math.min(1,scrollY/Math.max(1,h)))*100)+'%';const p=journeyProgress(),n=p*100;let index=D.journey.findIndex(s=>n>=s.from&&n<s.to);if(index<0)index=D.journey.length-1;const s=D.journey[index];$('filmPct').textContent=String(Math.round(n)).padStart(2,'0')+'%';if(index!==activeIndex){activeIndex=index;$('filmPoster').classList.toggle('full-photo',index<5);$('filmPoster').dataset.slot='journey-'+s.id;$('filmPoster').dataset.original=assetUrl(s.poster);$('filmPoster').style.backgroundImage=`url("${window.ZariPhotoSources?.[assetUrl(s.poster)]||assetUrl(s.poster)}")`;$('filmTag').textContent=s.tag;$('filmTitle').textContent=s.title;$('filmDescription').textContent=s.description;$('filmDetail').innerHTML=img(s.detailImage,'Illustrative chapter detail')+`<span>${esc(s.detail)}</span>`;$('filmContent').classList.remove('swap');void $('filmContent').offsetWidth;$('filmContent').classList.add('swap');document.querySelectorAll('#chapterProgress button').forEach((b,i)=>{b.classList.toggle('done',i<index);b.classList.toggle('active',i===index);b.setAttribute('aria-current',i===index?'step':'false')});$('prevChapter').disabled=index===0;$('nextChapter').disabled=index===D.journey.length-1}setMode(index,p)}
function requestUpdate(){if(!rafPending){rafPending=true;requestAnimationFrame(update)}}
function goChapter(index){index=Math.min(D.journey.length-1,Math.max(0,index));const s=D.journey[index],section=$('odyssey'),stage=$('filmStage'),range=section.offsetHeight-stage.offsetHeight;const mid=(s.from+s.to)/200;const top=scrollY+section.getBoundingClientRect().top-$('nav').offsetHeight+range*mid;scrollTo({top,behavior:reduced?'instant':'smooth'})}
$('chapterProgress').innerHTML=D.journey.map((s,i)=>`<button aria-label="Go to chapter ${i+1}: ${esc(s.tag)}" data-chapter="${i}"></button>`).join('');$('chapterProgress').onclick=e=>{const b=e.target.closest('[data-chapter]');if(b)goChapter(+b.dataset.chapter)};$('prevChapter').onclick=()=>goChapter(activeIndex-1);$('nextChapter').onclick=()=>goChapter(activeIndex+1);
video.addEventListener('loadedmetadata',seek);video.addEventListener('loadeddata',()=>{if(!videoError&&lastClip){video.classList.add('visible');seek()}});video.addEventListener('seeked',()=>{if(!videoError&&lastClip)video.classList.add('visible');seek()});video.addEventListener('error',()=>{if(lastClip){videoError=true;video.classList.remove('visible');$('filmStatus').textContent='FILM UNAVAILABLE · STORYBOARD'}});
window.addEventListener('scroll',requestUpdate,{passive:true});window.addEventListener('resize',requestUpdate,{passive:true});
function studio(){openDialog(`<p class="eyebrow">Film production integration</p><h2>Film studio</h2><p>The website includes a working scroll-to-video-time engine. No finished cinematic footage is bundled yet. The current journey is an honest photographic storyboard.</p><p>Import a local rendered MP4 or WebM to preview it immediately. Files stay in your browser and are not uploaded. Reloading resets these temporary imports.</p><div class="film-upload-row"><label>Full continuous film <small>Overrides chapter clips</small></label><input type="file" accept="video/mp4,video/webm,video/quicktime" id="fullFilmInput"></div>${D.journey.map(s=>`<div class="film-upload-row"><label>${esc(s.tag)}<small>${filmUrls.has(s.id)||s.src?'Film available':'Missing — '+esc(s.filename)}</small></label><input type="file" accept="video/mp4,video/webm,video/quicktime" data-film="${s.id}"></div>`).join('')}<div class="modal-actions"><button class="btn forest-btn" id="previewFilm">Preview journey ↗</button><button class="btn" id="resetFilms">Reset imported films</button></div>`);$('fullFilmInput').onchange=e=>{const f=e.target.files[0];if(!f)return;if(fullFilm&&fullFilm.startsWith('blob:'))URL.revokeObjectURL(fullFilm);fullFilm=URL.createObjectURL(f);requestUpdate();toast('Full film loaded for preview')};body.querySelectorAll('[data-film]').forEach(input=>{input.onchange=e=>{const f=e.target.files[0],id=e.target.dataset.film;if(!f)return;if(filmUrls.has(id))URL.revokeObjectURL(filmUrls.get(id));filmUrls.set(id,URL.createObjectURL(f));requestUpdate();toast('Chapter film loaded')}});$('previewFilm').onclick=()=>{closeDialog();goChapter(0)};$('resetFilms').onclick=()=>{if(fullFilm?.startsWith('blob:'))URL.revokeObjectURL(fullFilm);fullFilm=D.masterFilm;filmUrls.forEach(u=>URL.revokeObjectURL(u));filmUrls.clear();requestUpdate();studio();toast('Temporary imports reset')}}
$('studioBtn').onclick=studio;
document.addEventListener('click',e=>{inquirySource=e.target.closest('section,footer,header')?.id?.slice(0,100)||'Product detail';const b=e.target.closest('[data-product],[data-inquiry],[data-recipe],[data-gallery],[data-process],[data-close]');if(!b)return;if(b.hasAttribute('data-close'))closeDialog();else if(b.hasAttribute('data-inquiry'))inquiry(b.dataset.inquiry,b.dataset.productRef);else if(b.hasAttribute('data-product'))showProduct(b.dataset.product);else if(b.hasAttribute('data-recipe'))recipe(b.dataset.recipe);else if(b.hasAttribute('data-process'))gallery(+b.dataset.process,true);else if(b.hasAttribute('data-gallery'))gallery(+b.dataset.gallery)});
productGrid();observeReveals();document.documentElement.classList.add('js');requestUpdate();

const linked=location.pathname.match(/^\/catalogue\/([a-zA-Z0-9_-]+)\/?$/);if(linked)showProduct(linked[1]);

});
