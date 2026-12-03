// Apply replacements to the existing elements so the storefront owns their layout and motion.
window.ZariImages = (() => {
  let sources = {};
  const loaded = new Map();
  async function resolve(value) {
    if (!loaded.has(value)) {
      const pending = (async () => {
        let url = value;
        if (/^upload:[a-f0-9]{64}$/.test(value)) {
          url = await ZariBusiness.request('photos/' + value.slice(7));
          if (!url?.startsWith('data:image/webp;base64,')) throw Error('Missing upload');
        } else if (!value.startsWith('https://')) throw Error('Invalid image link');
        const test = new Image();
        test.referrerPolicy='no-referrer';
        test.src=url;
        await test.decode();
        return url;
      })();
      loaded.set(value,pending);
    }
    return loaded.get(value);
  }
  function apply(element) {
    const original=element.dataset.original;
    if(!original)return;
    const source=sources[element.dataset.slot] || original;
    if(element.tagName==='IMG') {
      if(element.getAttribute('src')!==source)element.setAttribute('src',source);
    } else {
      element.style.backgroundImage='url("'+source.replace(/["\\\n\r]/g,encodeURIComponent)+'")';
    }
  }
  function scan(root) {
    if(root.nodeType!==1)return;
    if(root.matches('[data-slot]'))apply(root);
    root.querySelectorAll('[data-slot]').forEach(apply);
  }
  function replace(resolved) {
    sources=resolved;
    scan(document.documentElement);
  }
  new MutationObserver(records=>{
    for(const r of records){
      if(r.type==='attributes')apply(r.target);
      else r.addedNodes.forEach(scan);
    }
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-slot','data-original']});
  const ready=(async()=>{
    const manifest=await ZariBusiness.request('images',{signal:AbortSignal.timeout(12000)}) || {};
    const entries=await Promise.all(Object.entries(manifest).map(async ([slot,v])=>{
      try {
        const url=await Promise.race([resolve(v),new Promise((_,reject)=>setTimeout(reject,20000))]);
        return [slot,url];
      } catch {return [slot,null];}
    }));
    replace(Object.fromEntries(entries));
  })().catch(()=>{});
  return {ready,resolve,replace};
})();
