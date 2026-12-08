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
    ['From everyday comfort to a celebration spread, ZARI is made to belong at the table.', 'Brand story · ZARI'],
    ['A spoonful of ghee and a pinch of toasted cumin are all we would add to a bowl of warm rice.', 'Jeera rice · ZARI kitchen'],
    ['For lemon rice, scatter the roasted peanuts over the bowl just before serving. That last handful brings the crunch.', 'Lemon rice · ZARI kitchen'],
    ['Our favourite part of a biryani is lifting the lid at the table and letting the cardamom and mint speak first.', 'Sunday biryani · ZARI kitchen'],
    ['A little chilled curd, a few curry leaves and a mustard-seed tempering turn rice into a lovely summer lunch.', 'Curd rice · ZARI kitchen'],
    ['For a festive finish, we like a bowl of kheer with crushed pistachios and just a thread of saffron.', 'Saffron kheer · ZARI kitchen']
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

  function rotate(track) {
    let held = false;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let animation;
    const advance = () => {
      if (track.children.length < 2) return;
      if (animation) animation.finish();
      const first = track.firstElementChild;
      const width = track.clientWidth;
      track.append(first);
      if (!motion.matches) {
        const frames = [{transform:'translateX('+width+'px)'},{transform:'translateX(0)'}];
        for (const item of track.children) animation = item.animate(frames,{duration:380,easing:'ease-out'});
      }
    };
    track.tabIndex = 0;
    track.onclick = () => { held = !held; };
    track.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {event.preventDefault();held=!held;}
      if (event.key === 'ArrowRight') {held=true;advance();}
    };
    setInterval(() => {
      const box=track.getBoundingClientRect();
      if (!held && !document.hidden && !motion.matches && box.top<innerHeight && box.bottom>0) advance();
    },2500);
  }
  rotate(brandTrack);
  rotate(customerTrack);
  function load(){customerTrack.replaceChildren();return ZariBusiness.request('customerReviews').then(data => {
    const reviews = Object.values(data || {}).sort((a, b) => b.createdAt - a.createdAt);
    const summary = document.querySelector('#main-review-summary');
    if (!reviews.length) {
      summary.textContent = 'Be the first customer to share your experience.';
      customerTrack.append(card('Your experience could be the first story shared here. Tell us what you cooked and how it turned out.', 'Your review could appear here', 'empty-review-card'));
      return;
    }
    const average = reviews.reduce((total, review) => total + Number(review.score), 0) / reviews.length;
    const number=document.createElement('strong');
    number.textContent=average.toFixed(1);
    const count=document.createElement('span');
    count.textContent='out of 5 · '+reviews.length+' '+(reviews.length===1?'review':'reviews');
    summary.replaceChildren(number,document.createTextNode(' '),count);
    for (const review of reviews) customerTrack.append(card(review.comment, review.author + ' · ' + review.score + '/5', 'customer-review-card'));
  }).catch(() => {
    document.querySelector('#main-review-summary').textContent = 'Customer feedback could not be loaded.';
    const retry=document.createElement('button');
    retry.type='button';retry.className='btn';retry.textContent='Try again';
    retry.onclick=e=>{e.stopPropagation();load()};
    customerTrack.replaceChildren(retry);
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
