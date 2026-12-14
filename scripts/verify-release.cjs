'use strict';
// Verify the complete single-archive release, including all bundled films.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const strict=process.argv.includes('--strict');
const fileHash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function absolute(rel){const p=path.resolve(root,rel);if(!p.startsWith(root+path.sep))throw Error('Invalid release path');return p;}
try{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'release-manifest.json'),'utf8'));
 const missing=[];
 for(const f of manifest.files){const p=absolute(f.path);if(!fs.existsSync(p)||!fs.statSync(p).isFile())missing.push(f.path);else if(strict&&(fs.statSync(p).size!==f.size||fileHash(p)!==f.sha256))throw Error('Release differs from original: '+f.path);}
 if(missing.length)throw Error('Incomplete extraction. Extract the complete ZIP again. Missing:\n'+missing.join('\n'));
 for(const media of manifest.media){const p=absolute(media.path);if(fs.statSync(p).size!==media.size||fileHash(p)!==media.sha256)throw Error('Damaged film: '+media.path+' — extract the complete ZIP again.');}
 console.log('ZARI release verified: '+manifest.files.length+' files present; all bundled videos match original release checksums.'+(strict?' All source hashes match.':''));
}catch(e){console.error('\nZARI setup error: '+e.message);process.exitCode=1;}
