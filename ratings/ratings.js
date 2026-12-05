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
async function loadReviews() {
  const summary = document.querySelector('#summary');
  try {
    const data = await ZariBusiness.request('customerReviews');
    const reviews = Object.values(data || {}).sort((a,b) => b.createdAt-a.createdAt);
    if (!reviews.length) { summary.textContent = 'No ratings yet. Be the first to share your experience.'; return; }
    const average = reviews.reduce((n,r) => n+r.score,0)/reviews.length;
    summary.textContent = average.toFixed(1)+' out of 5 · '+reviews.length+' '+(reviews.length===1?'review':'reviews');
    for (const r of reviews) {
      const card = document.createElement('article'), title=document.createElement('h3'), body=document.createElement('p');
      title.textContent = r.author+' · '+r.score+'/5'; body.textContent=r.comment;
      card.append(title,body);document.querySelector('#reviews').append(card);
    }
  } catch { summary.textContent = 'Ratings could not load. Refresh to try again.'; }
}
loadReviews();
form.addEventListener('submit',async e => {
  e.preventDefault();
  const result=document.querySelector('#result'),button=form.querySelector('button');
  const author=form.elements.author.value.trim(),comment=form.elements.comment.value.trim();
  if(!author || comment.length<5){result.textContent='Enter a display name and at least five characters of feedback.';return;}
  button.disabled=true;result.textContent='Sending…';
  try{
    const user=await ZariBusiness.identity();
    await ZariBusiness.write('reviewInbox/'+user.uid,{author,comment,score:Number(form.elements.score.value),createdAt:{'.sv':'timestamp'}},await user.getIdToken());
    form.reset();highlight();result.textContent='Thank you. Your review has been sent for moderation.';
  }catch{result.textContent='Could not submit. You can have one review awaiting moderation at a time. Please try again later.';}
  finally{button.disabled=false;}
});
