(() => {
  const customerTrack = document.querySelector('#main-customer-reviews');
  const brandTrack = document.querySelector('#main-brand-testimonials');
  if (!customerTrack || !brandTrack) return;

  const brandTestimonials = [
    ['A considered rice brand should make everyday cooking feel intentional. ZARI brings that quiet confidence to the table.', 'Brand story · ZARI'],
    ['From the first grain to the final serving, care is the detail that makes a familiar meal memorable.', 'Brand story · Shubh Lakshmi Foods'],
    ['Good rice gives a dish room to speak. ZARI is made for the recipes families return to, again and again.', 'Kitchen note · ZARI'],
    ['The best pantry staples are dependable, beautiful, and ready for the moments that matter.', 'Brand story · ZARI'],
    ['Every grain has a role in the meal. Our work is to help it arrive with character and care.', 'Mill note · Shubh Lakshmi Foods'],
    ['ZARI is imagined for generous tables, thoughtful recipes, and the pleasure of cooking well.', 'Kitchen note · ZARI'],
    ['A warm bowl of rice can turn an ordinary evening into something worth remembering.', 'Brand story · ZARI'],
    ['We believe quality begins long before the pack reaches the kitchen.', 'Mill note · Shubh Lakshmi Foods'],
    ['The small details matter: the aroma, the texture, and the way a meal brings people together.', 'Kitchen note · ZARI'],
    ['From everyday comfort to a celebration spread, ZARI is made to belong at the table.', 'Brand story · ZARI']
  ];

  function card(text, byline, className = '') {
    const item = document.createElement('article');
    item.className = className;
    const stars = document.createElement('div');
    stars.className = 'main-review-stars';
    if (className === 'customer-review-card') { const score=Number(byline.match(/([1-5])\/5$/)[1]); stars.textContent='★'.repeat(score)+'☆'.repeat(5-score); }
    const quote = document.createElement('blockquote');
    quote.textContent = text;
    const footer = document.createElement('footer');
    footer.textContent = byline;
    item.append(stars, quote, footer);
    return item;
  }

  for (const [text, byline] of brandTestimonials) brandTrack.append(card(text, byline, 'brand-testimonial-card'));

  function setupRotation(track, controls) {
    let current = 0;
    let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer;
    const cards = () => track.children.length;
    const show = (index, smooth = true) => {
      if (!cards()) return;
      current = (index + cards()) % cards();
      track.scrollTo({ left: current * track.clientWidth, behavior: smooth && !paused ? 'smooth' : 'instant' });
    };
    const schedule = () => {
      clearTimeout(timer);
      controls.pause.textContent = paused ? 'Play' : 'Pause';
      if (!paused && cards() > 1) timer = setTimeout(() => { show(current + 1); schedule(); }, 5600);
    };
    controls.next.onclick = () => { paused = true; show(current + 1); schedule(); };
    controls.prev.onclick = () => { paused = true; show(current - 1); schedule(); };
    controls.pause.onclick = () => { paused = !paused; schedule(); };
    track.addEventListener('pointerdown', () => { paused = true; schedule(); }, { passive: true });
    track.addEventListener('mouseenter', () => { clearTimeout(timer); });
    track.addEventListener('mouseleave', schedule);
    schedule();
  }

  const controls = {
    prev: document.querySelector('#main-review-prev'),
    next: document.querySelector('#main-review-next'),
    pause: document.querySelector('#main-review-pause')
  };
  const brandButtons=controls.prev.parentElement.cloneNode(true);
  brandButtons.querySelectorAll('button').forEach(b=>{b.removeAttribute('id');b.setAttribute('aria-label',b.getAttribute('aria-label').replace('customer review','brand testimonial'))});
  brandTrack.before(brandButtons);
  const [prev,next,pause]=brandButtons.querySelectorAll('button');
  setupRotation(brandTrack,{prev,next,pause});
  controls.prev.parentElement.hidden=true;


  function load(){customerTrack.replaceChildren();return ZariBusiness.request('customerReviews').then(data => {
    const reviews = Object.values(data || {}).sort((a, b) => b.createdAt - a.createdAt);
    const summary = document.querySelector('#main-review-summary');
    if (!reviews.length) {
      summary.textContent = 'Be the first customer to share your experience.';
      customerTrack.append(card('Your experience could be the first story shared here. Tell us what you cooked and how it turned out.', 'Your review could appear here', 'empty-review-card'));
      return;
    }
    const average = reviews.reduce((total, review) => total + Number(review.score), 0) / reviews.length;
    summary.textContent = average.toFixed(1) + ' out of 5 · ' + reviews.length + ' ' + (reviews.length === 1 ? 'review' : 'reviews');
    for (const review of reviews) customerTrack.append(card(review.comment, review.author + ' · ' + review.score + '/5', 'customer-review-card'));
    if(reviews.length>1){controls.prev.parentElement.hidden=false;setupRotation(customerTrack, controls);}
  }).catch(() => {
    document.querySelector('#main-review-summary').textContent = 'Customer feedback will appear here.';
  });
  }
  load();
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

picker.addEventListener('change',highlight);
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
    await load();document.querySelector('#ratings').scrollIntoView();
  }catch(error){result.textContent=error.message||'Could not publish. Please try again.';}
  finally{button.disabled=false;}
});

})();
