'use strict';
// The PNG picker is a small WinRT bridge built with the in-box framework.
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const root=__dirname,os=process.env.SystemRoot;
const net=path.join(os,'Microsoft.NET/Framework64/v4.0.30319');
const sdk=path.join(process.env['ProgramFiles(x86)'],'Windows Kits/10/UnionMetadata');
const winmd=process.env.SORA_WINMD||fs.readdirSync(sdk).filter(s=>/^10\./.test(s)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
 .map(dir=>path.join(sdk,dir,'Windows.winmd')).find(f=>fs.existsSync(f));
if(!winmd)throw Error('Install a Windows 10 or 11 SDK or point SORA_WINMD to Windows.winmd.');
const refs=['System.Runtime','System.Runtime.InteropServices.WindowsRuntime','System.Runtime.WindowsRuntime'].map(n=>path.join(net,n+'.dll'));
refs.push(winmd);
const args=['/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/win32icon:'+path.join(root,'build/icon.ico'),
 '/out:'+path.join(root,'build/SoratelierShare.exe'),...refs.map(r=>'/reference:'+r),path.join(root,'share/Share.cs')];
const r=spawnSync(path.join(net,'csc.exe'),args,{cwd:root,stdio:'inherit',windowsHide:true});
if(r.error||r.status!==0)throw r.error||Error('Could not compile Windows Share.');
const test=spawnSync(path.join(root,'build/SoratelierShare.exe'),[path.join(root,'build/icon.png'),'--verify'],
 {cwd:root,stdio:'inherit',windowsHide:true,timeout:18000});
if(test.error||test.status!==0)throw test.error||Error('Share package self-test failed: '+test.status);
console.log('Windows Share PNG package passed verification.');
