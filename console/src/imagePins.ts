export function mountImagePins(doc:Document,enabled:()=>boolean,choose:(element:HTMLElement)=>void){
 const view=doc.defaultView!;
 const layer=doc.createElement('div');
 layer.setAttribute('popover','manual');
 layer.style.cssText='position:fixed;inset:0;margin:0;width:100%;height:100%;background:transparent;border:0;padding:0;pointer-events:none;overflow:visible;z-index:2147483647';
 const pins=new Map<HTMLElement,HTMLButtonElement>();
 function render(){
    const modal=doc.querySelector<HTMLElement>('dialog[open]');
    const parent=modal || doc.body;
    if(layer.parentElement!==parent){parent.append(layer);if(layer.showPopover)layer.showPopover();}
    layer.style.display=enabled()?'block':'none';
    if(!enabled())return;
    const visible=new Set();
    for(const element of parent.querySelectorAll<HTMLElement>('[data-slot]')){
      const style=view.getComputedStyle(element);
      if(style.visibility==='hidden' || Number(style.opacity)<.1 || (element.matches('.cx-shot')&&!element.matches('.active')))continue;
      const r=element.getBoundingClientRect();
      let left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(doc.documentElement.clientWidth,r.right),bottom=Math.min(view.innerHeight,r.bottom);
      // Respect scroll tracks and clipped panels without changing their markup.
      for(let a=element.parentElement;a && a!==doc.body;a=a.parentElement){
        const s=view.getComputedStyle(a);
        if(s.visibility==='hidden'||Number(s.opacity)<.1){right=left;break;}
        if(/hidden|clip|auto|scroll/.test(s.overflowX+s.overflowY)){
          const box=a.getBoundingClientRect();
          left=Math.max(left,box.left);right=Math.min(right,box.right);top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);
        }
      }
      if(right-left<24 || bottom-top<24)continue;
      visible.add(element);
      let button=pins.get(element);
      if(!button){
        button=doc.createElement('button');button.type='button';button.textContent='✎';
        button.style.cssText='position:absolute;pointer-events:auto;border:2px solid white;border-radius:50%;width:36px;height:36px;background:#194a36;color:white;font: bold 21px/1 sans-serif;box-shadow:0 2px 8px #0007;cursor:pointer;padding:0';
        button.onclick=()=>choose(element);pins.set(element,button);layer.append(button);
      }
      button.setAttribute('aria-label','Edit image: '+(element.getAttribute('alt')||element.dataset.slot));button.title=button.getAttribute('aria-label')!;
      button.style.left=Math.max(left,right-42)+'px';button.style.top=Math.min(top+6,bottom-34)+'px';
    }
    for(const [element,button] of pins)if(!visible.has(element)){button.remove();pins.delete(element);}
  }
 render();
 const timer=view.setInterval(render,200);
 return ()=>{view.clearInterval(timer);layer.remove();pins.clear()};
}
