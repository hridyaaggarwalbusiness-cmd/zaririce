// Apply replacements to the existing elements so the storefront owns their layout and motion.
window.ZariImages = (() => {
  let sources = {};
  const originalRatios = {
  "biryani.webp": "2292 / 1011",
  "classic.webp": "729 / 1020",
  "collection.webp": "3783 / 1455",
  "craft-cleaning.webp": "1536 / 680",
  "craft-inspection.webp": "1536 / 680",
  "craft-mill.webp": "1536 / 680",
  "craft-packing.webp": "1536 / 680",
  "craft-selection.webp": "1536 / 680",
  "craft-sorting.webp": "1536 / 680",
  "curtain.webp": "1672 / 941",
  "facility.webp": "2292 / 1014",
  "factory-equipment.png": "1000 / 560",
  "factory-facility.png": "840 / 560",
  "food-real.webp": "2550 / 1200",
  "grain-real.webp": "2520 / 1440",
  "harvest.webp": "2292 / 1011",
  "hero-crop.webp": "3423 / 1470",
  "hero.webp": "3840 / 1225",
  "journey-collection.webp": "1672 / 941",
  "journey-facility.png": "500 / 375",
  "journey-food-real.webp": "2550 / 1200",
  "journey-grain-real.png": "347 / 260",
  "journey-harvest.png": "2000 / 2000",
  "journey-paddy.png": "480 / 360",
  "journey-processing.png": "1000 / 571",
  "journey-raw-rice.webp": "2292 / 1011",
  "journey-reveal.webp": "1672 / 941",
  "journey-royal.webp": "1161 / 1398",
  "paddy.webp": "2292 / 1011",
  "pearl.webp": "660 / 1041",
  "process-stage-1.png": "1536 / 1024",
  "process-stage-2.png": "1024 / 683",
  "process-stage-3.png": "1000 / 571",
  "process-stage-4.png": "347 / 260",
  "process-stage-5.png": "1536 / 1024",
  "processing.webp": "2292 / 1014",
  "raw-rice.webp": "2292 / 1011",
  "reveal-alt.webp": "1458 / 591",
  "reveal.webp": "1530 / 582",
  "royal.webp": "1161 / 1398",
  "signature.webp": "762 / 1155",
  "story-farm.png": "462 / 260",
  "story-farmer.png": "1500 / 1000"
};
  const loaded = new Map();
  async function resolve(value) {
    if (!loaded.has(value)) {
      const pending = (async () => {
        let url = value;
        if (/^media:[a-f0-9]{64}$/.test(value)) {
          if(!window.ZariCMS)await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
          url=await window.ZariCMS.media(value.slice(6));
        } else if (/^upload:[a-f0-9]{64}$/.test(value)) {
          url = await ZariBusiness.request('photos/' + value.slice(7));
          if (!url?.startsWith('data:image/webp;base64,')) throw Error('Missing upload');
        } else if (!value.startsWith('https://')) throw Error('Invalid image link');
        const test = new Image();
        test.referrerPolicy='no-referrer';
        test.src=url;
        await test.decode();
        return url;
      })();
      loaded.set(value,Promise.race([pending,new Promise((_,reject)=>setTimeout(()=>reject(Error('Image timed out')),20000))]));
    }
    return loaded.get(value);
  }
  const upgrades = new Map();
  const desired = new WeakMap();
  function showPhoto(element,source) {
    const isImage = element.tagName === 'IMG';
    function show(url) {
      if(isImage) {
        if(element.getAttribute('src') !== url)element.setAttribute('src',url);
      } else {
        element.style.backgroundImage = 'url(' + JSON.stringify(url) + ')';
      }
    }
    const photo = window.ZariPhotos?.[source];
    if(!photo) { desired.set(element,source); show(source); return; }
    const width = (element.clientWidth || innerWidth) * devicePixelRatio;
    const full = element.dataset.slot === 'page-1' ? source : width <= 800 ? photo[1] : width <= 1600 ? photo[2] : source;
    if(desired.get(element) === full)return;
    desired.set(element,full);
    show(photo[0]);
    if(!upgrades.has(full)){
      const image = new Image();
      image.decoding = 'async';
      image.src = full;
      upgrades.set(full,image.decode());
    }
    upgrades.get(full).then(()=>{
      if(desired.get(element) === full)show(full);
    }).catch(()=>{upgrades.delete(full);desired.delete(element);});
  }
  function apply(element) {
    const original=element.dataset.original;
    if(!original)return;
    const source=sources[element.dataset.slot] || original;
    if(element.tagName==='IMG') {
      if(source!==original && !element.dataset.preservedRatio && getComputedStyle(element).aspectRatio==='auto'){
        const ratio=originalRatios[original.split('/').pop()];
        if(ratio){element.style.aspectRatio=ratio;element.dataset.preservedRatio='true';}
      }else if(source===original && element.dataset.preservedRatio){
        element.style.removeProperty('aspect-ratio');delete element.dataset.preservedRatio;
      }
      if(source!==original)element.referrerPolicy='no-referrer';
    }
    showPhoto(element,source);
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
  scan(document.documentElement);
  const ready=(async()=>{
    const manifest=await ZariBusiness.request('images',{signal:AbortSignal.timeout(12000)}) || {};
    const entries=await Promise.all(Object.entries(manifest).map(async ([slot,v])=>{
      try {
        const url=await resolve(v);
        return [slot,url];
      } catch {return [slot,null];}
    }));
    replace(Object.fromEntries(entries));
  })().catch(()=>{});
  return {ready,resolve,replace};
})();
