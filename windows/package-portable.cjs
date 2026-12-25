'use strict';
// Run after electron-builder --win --dir. Reuse the toolset pinned by the lockfile.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {getMakeNsisPath,getNsisPluginsPath}=require('app-builder-lib/out/toolsets/windows');
const {getPath7za}=require('app-builder-lib/out/toolsets/7zip');
const {version}=require('./package.json');
const root=__dirname,out=path.join(root,'dist'),input=path.join(out,'win-unpacked');
const verifyOnly=process.argv.includes('--verify-only');
function run(exe,args,cwd,env={}){
 const r=spawnSync(exe,args,{cwd,env:{...process.env,...env},encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
 if(r.error||r.status!==0)throw r.error||Error([exe,r.status,r.stderr,r.stdout].join('\n'));
 return r.stdout
}
function sha(file){
 const h=crypto.createHash('sha256'),buf=Buffer.allocUnsafe(4*1024*1024);
 const fd=fs.openSync(file,'r');
 try{
   for(;;){const n=fs.readSync(fd,buf,0,buf.length,null);if(!n)break;h.update(buf.subarray(0,n))}
 }finally{fs.closeSync(fd)}
 return h.digest('hex')
}
function files(dir,rel='',manifest={files:[],dirs:[]}){
 const entries=fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1);
 manifest.dirs.push({dir:rel,count:entries.length});
 for(const item of entries){
   if(!/^[a-zA-Z0-9 ._()-]+$/.test(item.name))throw Error('Unexpected name in the runtime: '+item.name);
   const name=path.win32.join(rel,item.name),file=path.join(dir,item.name);
   if(item.isDirectory())files(file,name,manifest);
   else if(item.isFile())manifest.files.push({name,hash:sha(file),size:fs.statSync(file).size});
   else throw Error('Unexpected runtime member '+file)
 }
 return manifest
}
function validation(manifest){
 const verify=[];
 for(const [i,{dir,count}] of manifest.dirs.entries()){
  const folder=dir?'\\'+dir:'';
  verify.push('StrCpy $1 0','ClearErrors','FindFirst $2 $3 "$Runtime'+folder+'\\*.*"','IfErrors 0 +2','Return',
   'next'+i+':','StrCmp $3 "" finished'+i,'StrCmp $3 "." skip'+i,'StrCmp $3 ".." skip'+i,
   'IntOp $1 $1 + 1','skip'+i+':','FindNext $2 $3','Goto next'+i,'finished'+i+':','FindClose $2',
   'IntCmp $1 '+count+' +2 0 0','Return');
 }
 for(const {name,hash} of manifest.files)verify.push(
  'Push "SHA2-256"','Push "$Runtime\\'+name+'"','StdUtils::HashFile /NOUNLOAD','Pop $0','StrCmp $0 "'+hash+'" +2 0','Return');
 return verify.join('\r\n')+'\r\n'
}
(async()=>{
 if(process.platform!=='win32'||!/^\d+\.\d+\.\d+$/.test(version))throw Error('Build from Windows with a three-part version.');
 const [zip,nsis,plugins]=await Promise.all([getPath7za(),getMakeNsisPath(),getNsisPluginsPath()]);
 const manifest=files(input);
 if(!['Soratelier.exe','resources\\app.asar','resources\\SoratelierShare.exe','LICENSE.electron.txt','LICENSES.chromium.html'].every(n=>manifest.files.some(f=>f.name===n)))throw Error('Incomplete electron-builder output.');
 const id=version+'-'+crypto.createHash('sha256').update(JSON.stringify(manifest)).digest('hex').slice(0,20);
 const payload=path.join(out,'runtime-'+id+'.7z'),fingerprint=payload+'.sha256';
 if(!fs.existsSync(payload)||!fs.existsSync(fingerprint)||fs.readFileSync(fingerprint,'utf8').trim()!==sha(payload)){
   // Generate a new archive without ever updating an untrusted existing 7z.
   const tmp=path.join(out,'building-'+crypto.randomUUID()+'.7z');
   run(zip,['a','-t7z','-mx=5','-mf=BCJ','-mmt=2','-mtc=off','-mtm=off','-mta=off',tmp,'.'],input);
   run(zip,['t',tmp],out);
   fs.renameSync(tmp,payload);fs.writeFileSync(fingerprint,sha(payload))
 }
 const artifact=path.join(out,verifyOnly?'CheckLauncher.exe':'Soratelier.exe');
 const options={ARTIFACT:artifact,PAYLOAD:payload,VERSION:version,RUNTIME_ID:id,
   PLUGINS:path.join(plugins,'x86-unicode'),STDUTILS:path.join(root,'node_modules/app-builder-lib/templates/nsis/include/StdUtils.nsh')};
 const settings=Object.entries(options).map(([k,v])=>'!define '+k+' "'+v.replaceAll('$','$$$$')+'"').join('\r\n');
 fs.writeFileSync(path.join(out,'launcher.nsh'),'\ufeff'+settings+'\r\n');
 fs.writeFileSync(path.join(out,'verify.nsh'),validation(manifest));
 const flags=['-V2','-INPUTCHARSET','UTF8'];
 if(verifyOnly)flags.push('-DVERIFY_ONLY');
 const warnings=run(nsis.path,[...flags,path.join(root,'portable.nsi')],root,nsis.env);
 if(warnings.trim())console.log(warnings.trim());
 fs.writeFileSync(path.join(out,'runtime-manifest.json'),JSON.stringify({id,...manifest},null,2));
 console.log(path.basename(artifact),id,fs.statSync(artifact).size,'bytes',manifest.files.length,'verified entries')
})().catch(e=>{console.error(e.stack);process.exitCode=1});
