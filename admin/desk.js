'use strict';
const el = id => document.getElementById(id);
const stages = ['New','Contacted','Quoted','Won','Closed'];
const products = window.ZARI_DATA.products;
let auth, rows = [], rateTag;
const notify = message => { el('notice').textContent = message; };
const node = (tag,text) => Object.assign(document.createElement(tag), {textContent:text});
const token = () => auth.currentUser.getIdToken();
function followUpDue(row) {
  const now=new Date();
  const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  return row.followUp && row.followUp<=today && !['Won','Closed'].includes(row.stage);
}
function visibleRows() {
  const query = el('search').value.toLowerCase().trim();
  return rows.filter(row => (!el('due').checked || followUpDue(row)) && (!el('stageFilter').value || row.stage === el('stageFilter').value) &&
    [row.name,row.company,row.region,row.email,row.product].join(' ').toLowerCase().includes(query));
}
function render() {
  el('metrics').replaceChildren();
  for (const [name,count] of [['Total inquiries',rows.length],['Due follow-ups',rows.filter(followUpDue).length],['Awaiting contact',rows.filter(x=>x.stage==='New').length],['Quotes sent',rows.filter(x=>x.stage==='Quoted').length],['Won',rows.filter(x=>x.stage==='Won').length]]) {
    const card = node('article',name); card.append(node('strong',count)); el('metrics').append(card);
  }
  const list = el('list');list.replaceChildren();
  for (const row of visibleRows()) {
    const item=document.createElement('details');
    const summary=document.createElement('summary');
    const buyer=node('strong',row.company || row.name);
    buyer.append(node('small',row.company ? row.name : row.region));
    const stage=node('span',row.stage);
    stage.className='stage stage-'+row.stage.toLowerCase();
    summary.append(buyer,node('span',row.type),stage,node('span',row.followUp || '—'));
    item.append(summary);
    item.append(node('p',[new Date(row.createdAt).toLocaleDateString('en-IN'),row.name,row.email,row.region,row.product,row.quantity,row.pack,row.message].filter(Boolean).join('\n')));
    const label=node('label','Sales stage'),select=document.createElement('select');
    for(const stage of stages) select.add(new Option(stage,stage));
    select.value=row.stage;
    select.onchange=async()=>{
      select.disabled=true;
      try {await ZariBusiness.write('inquiries/'+row.id+'/stage',select.value,await token());row.stage=select.value;render();notify('Sales stage saved.');}
      catch(e){notify(e.message);select.value=row.stage;select.disabled=false;}
    };
    label.append(select);item.append(label);
    const followLabel=node('label','Follow-up date'),date=document.createElement('input');
    date.type='date';date.value=row.followUp || '';
    date.onchange=async()=>{
      date.disabled=true;
      try{await ZariBusiness.write('inquiries/'+row.id+'/followUp',date.value || null,await token());row.followUp=date.value;render();notify('Follow-up updated.');}
      catch(e){notify(e.message);date.value=row.followUp || '';date.disabled=false;}
    };
    followLabel.append(date);item.append(followLabel);list.append(item);
  }
  if(!list.children.length)list.append(node('p',rows.length?'No inquiries match these filters.':'New customer inquiries will appear here.'));
}
async function refresh() {
  const user=auth.currentUser, idToken=await token();
  const [inquiries,rateResponse]=await Promise.all([ZariBusiness.request('inquiries',{},idToken),fetch(ZariBusiness.ratesURL,{headers:{'X-Firebase-ETag':'true'},cache:'no-store'})]);
  if(!rateResponse.ok)throw Error('Could not load pricing.');
  const rates=await rateResponse.json() || window.ZARI_DATA.rates;
  if(user!==auth.currentUser)return;
  rateTag=rateResponse.headers.get('ETag');
  rows=Object.entries(inquiries || {}).map(([id,value])=>({id,...value})).sort((a,b)=>b.createdAt-a.createdAt);
  for (const product of products) el('price-'+product.id).value=rates[product.id];
  render();el('desk').hidden=false;el('gate').hidden=true;notify('');
}
el('export').onclick=()=>{
  const fields=['createdAt','name','email','company','region','product','quantity','type','stage','message'];
  const cell=v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
  const lines=[fields,...visibleRows().map(r=>fields.map(k=>k==='createdAt'?new Date(r[k]).toISOString():r[k]))];
  const url=URL.createObjectURL(new Blob([lines.map(line=>line.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='zari-inquiries.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
for(const stage of stages)el('stageFilter').add(new Option(stage,stage));
el('search').oninput=render;el('stageFilter').onchange=render;el('due').onchange=render;
for(const p of products){
  const label=node('label',p.name),input=document.createElement('input');input.id='price-'+p.id;input.type='number';input.min='.01';input.max='100000';input.step='.01';input.required=true;const photo=document.createElement('img');
  photo.src='preview/assets/'+p.image;photo.alt='';photo.loading='lazy';
  label.prepend(photo);label.append(node('small','INR per kg'),input);el('rates').append(label);
}
el('pricing').onsubmit=async e=>{
  e.preventDefault();const submit=e.currentTarget.querySelector('button');submit.disabled=true;
  try{
    const prices=Object.fromEntries(products.map(p=>[p.id,el('price-'+p.id).valueAsNumber]));
    if(!rateTag)throw Error('Refresh before publishing.');
    const url=new URL(ZariBusiness.ratesURL);url.searchParams.set('auth',await token());
    const response=await fetch(url,{method:'PUT',headers:{'if-match':rateTag},body:JSON.stringify(prices)});
    if(!response.ok)throw Error(response.status===412?'Prices changed in another session. Refresh and review before publishing.':'Prices could not be published.');
    await refresh();notify('Rates published to the storefront.');
  }catch(error){notify(error.message);}finally{submit.disabled=false;}
};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{el('workspace-title').textContent=b.dataset.tab==='pipeline'?'Inquiry pipeline':'Catalogue pricing';document.querySelectorAll('[data-tab]').forEach(t=>{const active=t===b;t.setAttribute('aria-pressed',active);el(t.dataset.tab).hidden=!active;});});
el('refresh').onclick=()=>refresh().catch(e=>notify(e.message));
async function start(){
  const config=await (await fetch('/__/firebase/init.json')).json();
  firebase.initializeApp(config);auth=firebase.auth();
  await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
  el('login').onsubmit=e=>{e.preventDefault();auth.signInWithEmailAndPassword(el('email').value.trim(),el('password').value).catch(()=>notify('Check your email and password, then try again.'));};
  el('reset').onclick=async()=>{if(!el('email').reportValidity())return;try{await auth.sendPasswordResetEmail(el('email').value.trim());notify('Check your inbox for password reset instructions.');}catch(e){notify(e.message);}};
  el('logout').onclick=()=>auth.signOut();
  auth.onAuthStateChanged(async user=>{
    el('logout').hidden=!user;el('desk').hidden=true;el('gate').hidden=false;rows=[];render();
    if(!user)return;
    if(!user.emailVerified){
      try{await user.sendEmailVerification();notify('Check your inbox for the verification link, then sign in again.');}
      catch{notify('Email verification is required. Use Set or reset password to verify mailbox ownership.');}
      await auth.signOut();return;
    }
    try{await refresh();}catch(e){notify(e.message);}
  });
}
el('login').onsubmit=e=>e.preventDefault();
start().catch(()=>notify('Sign-in is unavailable. Please try again later.'));
