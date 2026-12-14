// Only opted-in visits to the public site are counted. No personal contact details are collected.
(()=>{
 if(ZariBusiness.localPreview||window!==window.top||location.pathname.startsWith('/preview')||location.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)||typeof crypto.randomUUID!=='function')return;
 const button=document.getElementById('traffic-consent');if(!button)return;
 let consent=false;try{consent=localStorage.getItem('zari-analytics')==='yes'}catch{}
 const start=Date.now(),sid=crypto.randomUUID(),events={visit:1};let dirty=true,sending=false,visibleAt=document.hidden?0:start,elapsed=0;
 function record(k){if(consent){events[k]=(events[k]||0)+1;dirty=true}}
 function update(){button.textContent='Usage analytics: '+(consent?'on':'off');button.setAttribute('aria-pressed',String(consent));}
 button.onclick=()=>{if(!consent&&!confirm('Share anonymous visit and product interaction counts with ZARI? You can turn this off here at any time.'))return;consent=!consent;try{localStorage.setItem('zari-analytics',consent?'yes':'no')}catch{}update();if(consent)flush();};update();
 const source=(new URLSearchParams(location.search).get('utm_source')|| (document.referrer?new URL(document.referrer).hostname:'Direct')).slice(0,100);
 async function flush(){if(!consent||!dirty||sending||Date.now()-start>86400000)return;sending=true;dirty=false;
 try{const u=await ZariBusiness.identity();await ZariBusiness.write('telemetry/'+u.uid+'/'+sid,{start,device:innerWidth<700?'Mobile':innerWidth<1100?'Tablet':'Desktop',source,engaged:Math.round((elapsed+(visibleAt?Date.now()-visibleAt:0))/1000),events:{...events}},await u.getIdToken())}catch{dirty=true}finally{sending=false}}
 if(consent)flush();setInterval(flush,30000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(visibleAt)elapsed+=Date.now()-visibleAt;visibleAt=0;dirty=true;flush()}else visibleAt=Date.now()});
 document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;if(b.dataset.product)record('product_'+b.dataset.product);if(b.id==='compareButton')record('compare');if(b.hash==='#estimate')record('estimatorOpen');if(b.id==='rateQuote')record('quoteRequest')});
 document.addEventListener('change',e=>{if(e.target.id==='rateQuantity'||e.target.id==='rateProduct')record('estimate_'+document.getElementById('rateProduct').value);if(e.target.dataset.compare)record('compare_'+e.target.dataset.compare);if(e.target.id==='productSearch')record('catalogueSearch')});
})();
