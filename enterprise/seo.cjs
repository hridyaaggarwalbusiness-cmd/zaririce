// Materialize approved settings in the deployed HTML before any browser JavaScript executes.
const fs=require('node:fs');
const {getAccessToken}=require('firebase-tools/lib/auth');
async function main(){
 const {access_token}=await getAccessToken(process.env.FIREBASE_TOKEN,[]);
 const base='https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app/zariBusiness/';
 const read=async key=>{const r=await fetch(base+key+'.json',{headers:{Authorization:'Bearer '+access_token}});if(!r.ok)throw Error('Cannot read '+key);return r.json()};
 const [seo,published]=await Promise.all([read('seoDraft'),read('published')]);const site='https://zari-rice.web.app';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const url=(s,fallback)=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:fallback}catch{return fallback}};
 const template=fs.readFileSync('public/index.html','utf8');
 function page(settings,path,product){
  let html=template;
  if(settings.title)html=html.replace(/<title>[^<]*<\/title>/,'<title>'+esc(settings.title)+'</title>');
  if(settings.description)html=html.replace(/<meta[^>]*name="description"[^>]*>/,'<meta name="description" content="'+esc(settings.description)+'">');
  const profile=published.profile||{},structured=product?{'@type':'Product',name:product.name,description:product.summary,sku:product.sku||product.id}:{'@type':'Organization',name:profile.manufacturer||profile.brand,telephone:profile.phone,email:profile.email,address:profile.address};
  const canonical=url(settings.canonical,site+path);
  let head='<link rel="canonical" href="'+esc(canonical)+'">';
  for(const [k,v] of Object.entries({'og:title':settings.socialTitle||settings.title,'og:description':settings.socialDescription||settings.description,'og:image':url(settings.socialImage,''),'og:url':canonical}))if(v)head+='<meta property="'+k+'" content="'+esc(v)+'">';
  head+='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...structured}).replace(/</g,'\\u003c')+'</script>';
  return html.replace('<head>','<head>'+(product?'<base href="/">':'')).replace('</head>',head+'</head>');
 }
 const routes=['/'];fs.writeFileSync('public/index.html',page(seo||{},'/'));
 for(const [id,p] of Object.entries(published.products||{})){if(!/^[a-zA-Z0-9_-]+$/.test(id))continue;const path='/catalogue/'+id+'/';routes.push(path);fs.mkdirSync('public'+path,{recursive:true});fs.writeFileSync('public'+path+'index.html',page({title:p.seoTitle||p.name+' | ZARI',description:p.seoDescription||p.summary},path,p));}
 fs.writeFileSync('public/sitemap.xml','<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>'<url><loc>'+site+r+'</loc></url>').join('')+'</urlset>');
 fs.writeFileSync('public/robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n');fs.writeFileSync('admin-public/robots.txt','User-agent: *\nDisallow: /\n');
 fs.writeFileSync(process.env.RUNNER_TEMP+'/zari-seo-release.json',JSON.stringify({requestId:seo?.requestId||''}));
 if(process.argv.includes('--confirm')&&seo?.requestId===process.env.RELEASE_REQUEST&&seo.requestId){const r=await fetch(base+'seoDraft/status.json',{method:'PUT',headers:{Authorization:'Bearer '+access_token},body:JSON.stringify('Published')});if(!r.ok)throw Error('Could not record SEO publication.');}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
