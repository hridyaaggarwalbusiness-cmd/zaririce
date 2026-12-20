'use strict';
// A reproducible, dependency-free storefront build. Never publish the repository root.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public');
const files=['index.html','styles.css','components.css','exhibition.css','business.js','site-images.js','data.js','journey-film.js','storefront-data.js','app.js','collection-motion.js','visits.js','craft-motion.js','main-reviews.js'];
const folders=['assets','ratings'];
for(const name of [...files,...folders])if(!fs.existsSync(path.join(root,name)))throw Error('Missing storefront source: '+name);
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const name of files)fs.copyFileSync(path.join(root,name),path.join(out,name));
for(const name of folders)fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true});
for(const name of ['zari-grain-journey.mp4','zari-grain-journey-mobile.mp4','zari-grain-journey-original.mp4']){
 const film=path.join(out,'assets','films',name),fd=fs.openSync(film,'r');const h=Buffer.alloc(12);fs.readSync(fd,h,0,12,0);fs.closeSync(fd);if(h.toString('ascii',4,8)!=='ftyp')throw Error('Invalid MP4: '+name);
}
fs.writeFileSync(path.join(out,'404.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found | ZARI</title><h1>Page not found</h1><p><a href="/">Return to ZARI</a></p></html>');
console.log('Storefront built into public/ (only web assets, no private source/configuration).');

// Same cascade and relative URLs in one render-blocking stylesheet.
const sheets=['styles.css','ratings/ratings.css','components.css','exhibition.css'];
const css=sheets.map(f=>fs.readFileSync(path.join(out,f),'utf8')).join('\n');
const version=require('node:crypto').createHash('sha256').update(css).digest('hex').slice(0,12);
const bundle='storefront-'+version+'.css';
fs.writeFileSync(path.join(out,bundle),css);
const index=path.join(out,'index.html');
const html=fs.readFileSync(index,'utf8').replace(/<link [^>]*rel="stylesheet"[^>]*>/g,(tag)=>tag.includes('styles.css')?'<link rel="stylesheet" href="'+bundle+'"/>':'');
if(!html.includes(bundle))throw new Error('Missing stylesheet bundle');
fs.writeFileSync(index,html);
// Repackage the existing H.264 samples for progressive browser buffering.
// Keep the original files available for native playback and offline builds.
const {spawnSync,execFileSync}=require('node:child_process');
if(spawnSync('ffmpeg',['-version'],{stdio:'ignore'}).status===0){
  for(const track of ['hd','mobile']){
    const src=path.join(out,'assets','films','grain-'+track+'-v3.mp4');
    execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',src,'-map','0:v:0',
      '-c:v','copy','-movflags','+frag_keyframe+empty_moov+default_base_moof',
      src.replace(/\.mp4$/,'.stream.mp4')]);
  }
  fs.writeFileSync(index,html.replace('id="filmVideo"','id="filmVideo" data-stream="true"'));
}
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: https://zari-rice.web.app/sitemap.xml\n');
fs.writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://zari-rice.web.app/</loc></url></urlset>\n');
