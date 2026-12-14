'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../public');
assert(fs.existsSync(path.join(root,'index.html')),'Run build-storefront first');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const refs=[...html.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/g)].map(m=>m[1]);
let checked=0;
for(const ref of refs){if(!/^(assets\/|ratings\/|[^:/?#]+\.(?:js|css)(?:\?|$))/.test(ref))continue;const p=path.join(root,ref.split(/[?#]/)[0]);assert(fs.existsSync(p),'Missing '+ref);checked++;}
for(const name of fs.readdirSync(root).filter(x=>x.endsWith('.js')))execFileSync(process.execPath,['--check',path.join(root,name)],{stdio:'inherit'});
for(const name of ['scripts','console','admin','enterprise','firebase.json','business-rules.json','.github'])assert(!fs.existsSync(path.join(root,name)),'Non-public file leaked: '+name);
assert(!fs.existsSync(path.join(root,'assets/films/zari-original-film.js')),'Obsolete base64 media');
assert(html.includes('id="filmWatch"'),'Missing normal playback fallback');
console.log('PASS: '+checked+' storefront references; JS syntax; public directory isolation; film fallback.');
