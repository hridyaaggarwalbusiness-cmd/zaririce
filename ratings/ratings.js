const form = document.querySelector('#review-form');
const picker = form.querySelector('.star-picker');
for (let score = 1; score <= 5; score++) {
  const label = document.createElement('label');
  label.innerHTML = '<input type="radio" required name="score" value="'+score+'" aria-label="'+score+' out of 5"><span aria-hidden="true">☆</span>';
  picker.append(label);
}
function highlight() {
  picker.querySelectorAll('span').forEach((star,index) => star.textContent = index < Number(form.elements.score.value) ? '★' : '☆');
}
const brandTestimonials = [
  {quote:'A considered rice brand should make everyday cooking feel intentional. ZARI brings that quiet confidence to the table.',byline:'Brand story · ZARI'},
  {quote:'From the first grain to the final serving, care is the detail that makes a familiar meal memorable.',byline:'Brand story · Shubh Lakshmi Foods'},
  {quote:'Good rice gives a dish room to speak. ZARI is made for the recipes families return to, again and again.',byline:'Kitchen note · ZARI'}
];
function renderBrandTestimonials() {
  const list = document.querySelector('#testimonials-list');
  for (const item of brandTestimonials) {
    const card = document.createElement('article');
    const quote = document.createElement('blockquote');
    const byline = document.createElement('footer');
    quote.textContent = item.quote;
    byline.textContent = item.byline;
    card.append(quote, byline);
    list.append(card);
  }
}
picker.addEventListener('change',highlight);
async function loadReviews() {
  const summary = document.querySelector('#summary');
  try {
    const data = await ZariBusiness.request('customerReviews');
    const reviews = Object.entries(data || {}).map(([id,r])=>({...r,id})).sort((a,b) => b.createdAt-a.createdAt);
    if(reviews.some(r=>r.id===new URLSearchParams(location.search).get('review')))document.querySelector('#result').textContent='Your review is live.';
    if (!reviews.length) { document.querySelector('#first-review').hidden=false;summary.textContent = 'No ratings yet.'; return; }
    const average = reviews.reduce((n,r) => n+r.score,0)/reviews.length;
    summary.textContent = average.toFixed(1)+' out of 5 · '+reviews.length+' '+(reviews.length===1?'review':'reviews');
    displayReviews(reviews);
  } catch { summary.textContent = 'Ratings could not load. Refresh to try again.'; }
}
function displayReviews(reviews) {
  const carousel = document.querySelector('#carousel');
  const track = document.querySelector('#reviews');
  const rotation = document.querySelector('#rotation');
  const position = document.querySelector('#position');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  for (const [index, review] of reviews.entries()) {
    const card = document.createElement('article');
    card.setAttribute('aria-label', 'Review '+(index+1)+' of '+reviews.length);
    const stars = document.createElement('div');
    stars.className = 'review-stars';
    stars.setAttribute('role','img');
    stars.setAttribute('aria-label',review.score+' out of 5 stars');
    stars.textContent = '★'.repeat(review.score)+'☆'.repeat(5-review.score);
    const quote = document.createElement('blockquote');
    quote.textContent = review.comment;
    const byline = document.createElement('footer');
    byline.textContent = review.author;
    card.append(stars,quote,byline);
    track.append(card);
  }
  carousel.hidden = false;
  if (reviews.length < 2) return;
  document.querySelector('#controls').hidden = false;
  let paused = motion.matches;
  let hover = false;
  let timer;
  function index() { return Math.round(track.scrollLeft / track.clientWidth); }
  function move(step) {
    const next = (index()+step+reviews.length)%reviews.length;
    track.scrollTo({left:next*track.clientWidth,behavior:motion.matches?'instant':'smooth'});
  }
  function schedule() {
    clearTimeout(timer);
    rotation.textContent = paused ? 'Play' : 'Pause';
    if (!paused && !hover && !document.hidden) timer=setTimeout(()=>{move(1);schedule()},6500);
  }
  function update() {position.textContent=(index()+1)+' / '+reviews.length;}
  function stop() {paused=true;schedule();}
  document.querySelector('#prev').onclick=()=>{stop();move(-1)};
  document.querySelector('#next').onclick=()=>{stop();move(1)};
  rotation.onclick=()=>{paused=!paused;schedule()};
  carousel.addEventListener('focusin',e=>{if(e.target!==rotation)stop()});
  track.addEventListener('pointerdown',stop);
  carousel.addEventListener('mouseenter',()=>{hover=true;schedule()});
  carousel.addEventListener('mouseleave',()=>{hover=false;schedule()});
  track.addEventListener('scroll',update,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>{if(motion.matches)stop()});
  update();schedule();
}
loadReviews();
renderBrandTestimonials();
form.addEventListener('submit',async e => {
  e.preventDefault();
  const result=document.querySelector('#result'),button=form.querySelector('button');
  const author=form.elements.author.value.trim(),comment=form.elements.comment.value.trim();
  if(!author || comment.length<5){result.textContent='Enter a display name and at least five characters of feedback.';return;}
  button.disabled=true;result.textContent='Sending…';
  try{
    const id=crypto.randomUUID();
    await ZariBusiness.publishReview(id,{author,comment,score:Number(form.elements.score.value)});
    form.reset();highlight();result.textContent='Your review is live.';
    location.replace(location.pathname+'?review='+encodeURIComponent(id)+'#feedback');
  }catch(error){result.textContent=error.message||'Could not publish. Please try again.';}
  finally{button.disabled=false;}
});
