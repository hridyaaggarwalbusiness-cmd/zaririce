'use strict';
// Dependency-free, localhost-only development server. Production hosting is unchanged.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../public');
if(!fs.existsSync(path.join(root,'index.html')))require('./build-storefront.cjs');
let requestedPort=Number(process.env.PORT||8080);
const firstPort=requestedPort;
if(!Number.isInteger(requestedPort)||requestedPort<1||requestedPort>65535){console.error('PORT must be an integer between 1 and 65535.');process.exit(1);}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.webm':'video/webm','.ico':'image/x-icon'};
const films=['assets/films/zari-grain-journey.mp4','assets/films/zari-grain-journey-mobile.mp4','assets/films/zari-grain-journey-original.mp4'];
for(const f of ['index.html','journey-film.js']){
 if(!fs.existsSync(path.join(root,f))) {console.error('Missing '+f+' — extract the COMPLETE ZIP first.');process.exit(1);}
}
const missing=films.filter(f=>!fs.existsSync(path.join(root,f)));
for(const f of missing)console.warn('Missing '+f+' — rebuild the storefront from the complete source.');
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 let file;
 try{
  const url=new URL(req.url,'http://127.0.0.1');const rel=decodeURIComponent(url.pathname).replace(/^\/+/, '')||'index.html';
  file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||rel.split(/[\\/]/).some(x=>x.startsWith('.')))throw Error('Forbidden');
 }catch{res.writeHead(403);return res.end('Forbidden');}
 let stat;try{stat=fs.statSync(file);if(!stat.isFile())throw Error();}catch{res.writeHead(404,{'Content-Type':'text/plain'});return res.end('File not found');}
 const size=stat.size,headers={'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
 let start=0,end=size-1,code=200;
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end();}
  if(!m[1])start=Math.max(0,size-Number(m[2]));else {start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end();}
  code=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;
 }
 headers['Content-Length']=Math.max(0,end-start+1);res.writeHead(code,headers);
 if(req.method==='HEAD'||!size)return res.end();
 const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
server.on('error',err=>{if(err.code==='EADDRINUSE'&&!process.env.PORT&&requestedPort<Math.min(firstPort+9,65535)){requestedPort++;server.listen(requestedPort,'127.0.0.1');return;}if(err.code==='EADDRINUSE'){console.error('Port '+requestedPort+' is busy. Set PORT to a different port and retry.');}else console.error(err);process.exitCode=1;});
server.on('listening',()=>{
 const url=`http://127.0.0.1:${server.address().port}/`;
 console.log(`\nZARI local website: ${url}\n${missing.length?'One or more film files are missing. See warnings above.':'All three MP4 assets are present.'} Byte-range video seeking is enabled.\nKeep this window open. Ctrl+C stops the local server.\nLocal preview only; do not submit real commercial inquiries or reviews here.\n`);
 if(process.argv.includes('--open')&&process.platform==='win32')spawn('cmd.exe',['/d','/c','start','',url],{detached:true,stdio:'ignore',windowsHide:true}).unref();
});

server.listen(requestedPort,'127.0.0.1');
