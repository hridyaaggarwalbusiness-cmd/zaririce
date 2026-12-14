(() => {
  const section=document.querySelector('#ratings.zari-review-edition');
  if(!section)return;
  const $=id=>section.querySelector('#'+id);
  const track=$('main-customer-reviews'), summary=$('main-review-summary'), distribution=$('rv-distribution');
  const filter=$('rv-filter'), pagination=$('rv-pagination'), form=$('review-form'), picker=form.querySelector('.star-picker');
  const photo=section.querySelector('[data-review-photo]');
  photo.src=window.ZARI_PREVIEW_ASSETS?.[photo.dataset.reviewPhoto]||photo.dataset.reviewPhoto;
  // Clearly labeled local examples, never submitted or counted as customer feedback.
  let demo=false;
  const demoReviews=[
    {author:'Sample reviewer A',score:5,comment:'The grains stayed separate in our Sunday biryani. The texture made the whole meal feel special.'},
    {author:'Sample reviewer B',score:5,comment:'We tried it with a simple dal and jeera rice dinner. It cooked evenly and was easy to serve.'},
    {author:'Sample reviewer C',score:4,comment:'Lovely long grains and a pleasant aroma. I would happily try it again for a family meal.'},
    {author:'Sample reviewer D',score:5,comment:'A good choice for the pulao we made for guests. The rice held its shape beautifully.'},
    {author:'Sample reviewer E',score:4,comment:'The rice worked well in our everyday meals, especially with a light vegetable curry.'},
    {author:'Sample reviewer F',score:5,comment:'Our festive dinner came together nicely with a fragrant bowl of rice at the centre.'}
  ];
  let reviews=[],page=0,loaded=false;
  const interval=6000, motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pause=$('rv-pause');
  let timer=0,paused=motion.matches,visible=false;
  function currentReviews(){return reviews.filter(r=>filter.value==='all'||r.score===Number(filter.value));}
  function schedule(){clearTimeout(timer);if(!loaded||paused||!visible||document.hidden||track.matches(':hover')||track.contains(document.activeElement)||currentReviews().length<2)return;timer=setTimeout(()=>{page=(page+1)%currentReviews().length;render(true)},interval);}
  function pauseLabel(){pause.textContent=paused?'Resume':'Pause';pause.setAttribute('aria-label',paused?'Resume automatic review rotation':'Pause automatic review rotation');track.setAttribute('aria-live',paused?'polite':'off');}
  pause.onclick=()=>{paused=!paused;pauseLabel();schedule()};
  track.addEventListener('pointerenter',schedule);track.addEventListener('pointerleave',schedule);
  track.addEventListener('focusin',schedule);track.addEventListener('focusout',()=>requestAnimationFrame(schedule));
  document.addEventListener('visibilitychange',schedule);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule()},{threshold:.2}).observe(track);else visible=true;
  motion.addEventListener?.('change',()=>{paused=motion.matches;pauseLabel();schedule()});
  pauseLabel();
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
  function stars(score){const n=el('div','rv-stars','★'.repeat(Math.round(score))+'☆'.repeat(5-Math.round(score)));n.setAttribute('role','img');n.setAttribute('aria-label',score+' out of 5 stars');return n;}
  function card(review){const item=el('article','rv-card'),top=el('div','rv-card-top');top.append(stars(review.score),el('small','',demo?'Fictional sample':review.createdAt?new Date(review.createdAt).toLocaleDateString(undefined,{month:'short',year:'numeric'}):'Customer review'));
    const quote=el('blockquote','',review.comment),byline=el('div','rv-byline'),who=el('div');
    const initials=demo?'S':review.author.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
    who.append(el('strong','',review.author),el('small','',demo?'Fictional example':'Submitted feedback'));byline.append(el('span','rv-avatar',initials),who);item.append(top,quote,byline);return item;}
  function render(animate=false){const filtered=currentReviews();page=Math.max(0,Math.min(page,Math.max(0,filtered.length-1)));track.replaceChildren();
    if(!filtered.length){const empty=el('div','rv-empty');empty.append(el('p','',reviews.length?'No reviews match this rating.':'No customer reviews yet. Be the first to share your experience.'));track.append(empty);}
    else {const item=card(filtered[page]);track.append(item);if(animate&&!motion.matches&&!document.body.classList.contains('reduce-motion'))item.classList.add('rv-slide-in');}
    pagination.hidden=filtered.length<=1;$('rv-position').textContent=filtered.length?`${page+1} of ${filtered.length} ${demo?'samples':'reviews'}`:'';schedule();
  }
  function aggregate(real){summary.replaceChildren();distribution.replaceChildren();if(!real.length){summary.append(el('div','','No ratings yet'));$('rv-score-note').textContent=demo?'No live ratings yet. Fictional examples appear below.':'Be the first to rate your ZARI experience.';return;}
    const average=real.reduce((n,r)=>n+r.score,0)/real.length;summary.append(el('strong','',average.toFixed(1)),el('span','rv-outof','/ 5'),stars(average.toFixed(1)),el('span','rv-count',`${real.length} ${real.length===1?'customer review':'customer reviews'}`));
    for(let score=5;score>=1;score--){const count=real.filter(r=>r.score===score).length,row=el('div','rv-dist-row'),bar=el('div','rv-dist-track'),fill=el('i');fill.style.width=(100*count/real.length)+'%';bar.append(fill);row.append(el('span','',score+' ★'),bar,el('span','',String(count)));distribution.append(row);}$('rv-score-note').textContent='Based on submitted customer reviews.';
  }
  function display(real,unavailable=false){demo=real.length===0;reviews=demo?demoReviews:real;$('rv-demo').hidden=!demo;aggregate(real);
    if(unavailable){summary.replaceChildren(el('div','','Reviews could not be loaded.'));const retry=el('button','rv-cta','Try again');retry.type='button';retry.onclick=load;summary.append(retry);$('rv-score-note').textContent='Live ratings unavailable. Fictional examples below are not customer feedback.';}
    page=0;loaded=true;render();}
  async function load(){summary.textContent='Loading customer feedback…';
    try{const data=await ZariBusiness.request('customerReviews');const real=Object.values(data||{}).filter(r=>r&&typeof r.author==='string'&&typeof r.comment==='string'&&Number.isInteger(Number(r.score))&&Number(r.score)>=1&&Number(r.score)<=5).map(r=>({...r,score:Number(r.score)})).sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0));display(real);}catch{display([],true);}}
  filter.addEventListener('change',()=>{if(loaded){page=0;render()}});
  section.querySelector('[data-review-open]').addEventListener('click',()=>{$('write-review').open=true;});
  for(let score=1;score<=5;score++){const label=el('label');label.innerHTML='<input type="radio" required name="score" value="'+score+'" aria-label="'+score+' out of 5"><span aria-hidden="true">☆</span>';picker.append(label);}
  function highlight(){picker.querySelectorAll('span').forEach((star,index)=>star.textContent=index<Number(form.elements.score.value)?'★':'☆');}picker.addEventListener('change',highlight);
  form.addEventListener('submit',async e=>{e.preventDefault();const result=$('result'),button=form.querySelector('button'),author=form.elements.author.value.trim(),comment=form.elements.comment.value.trim();if(!author||comment.length<5){result.textContent='Enter a display name and at least five characters of feedback.';return;}if(ZariBusiness.localPreview){result.textContent='Local preview only. No data has been sent. Submit on the deployed website.';return;}button.disabled=true;result.textContent='Sending…';try{await ZariBusiness.publishReview(crypto.randomUUID(),{author,comment,score:Number(form.elements.score.value)});form.reset();highlight();result.textContent='Your review is live.';await load();section.scrollIntoView();}catch(error){result.textContent=error.message||'Could not publish. Please try again.';}finally{button.disabled=false;}});
  demo=true;reviews=demoReviews;loaded=true;$('rv-demo').hidden=false;render();
  load();
})();
