'use strict';
const {chromium}=require(process.env.SORA_PLAYWRIGHT||'playwright-core');
const {pathToFileURL}=require('node:url'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const out=n=>path.join(__dirname,'../test-output',n);
fs.mkdirSync(out(''),{recursive:true});
const pageUrl=pathToFileURL(path.join(__dirname,'../build/index.html')).href;
const open=p=>p.goto(pageUrl,{waitUntil:'domcontentloaded'}).then(()=>ready(p));
const ready=p=>p.waitForFunction(()=>document.getElementById('loading')?.hidden,{},{timeout:30000});
const shot=async(p,n)=>p.screenshot({path:out(n+'.png'),timeout:45000,scale:'css'});
const click=(p,id)=>p.locator(id.startsWith('#')||id.startsWith('.')?id:'#'+id).tap({timeout:16000});
const label=(p,s)=>p.getByRole('button',{name:s,exact:true}).last().tap();
const box=async(p,el='#paper')=>{
 const r=await p.locator(el).boundingBox();assert(r);return r
};
const xy=(r,x,y)=>({x:r.x+r.width*x,y:r.y+r.height*y});
const drag=async(p,coords,steps=6,el='#paper')=>{
 const r=await box(p,el),client=await p.context().newCDPSession(p);
 const action=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{...xy(r,x,y),id:3,radiusX:2,radiusY:2,force:.75}]});
 try{
  await action('touchStart',...coords[0]);
  for(let i=1;i<coords.length;i++)for(let n=1;n<=steps;n++){
   const t=n/steps,x=coords[i-1][0]*(1-t)+coords[i][0]*t,y=coords[i-1][1]*(1-t)+coords[i][1]*t;
   await action('touchMove',x,y)
  }
  await action('touchEnd')
 }finally{await client.detach()}
};
const sig=p=>p.evaluate(()=>{flushPaint();return {name:P.name,w:P.width,h:P.height,layers:P.layers.map(l=>[l.name,l.drawing?.kind||'paint',!!l.mask,l.opacity]),active:P.active,undo:undoList.length,art:IPV.crc(context(surface).getImageData(0,0,P.width,P.height).data),record:P.film.frames.length}});
const run=async(fn,opts={})=>{
 let b,p,attached=!!process.env.SORA_CDP,errors=[];
 try{
  if(attached){b=await chromium.connectOverCDP(process.env.SORA_CDP,{timeout:60000});p=b.contexts()[0].pages()[0];if(!p)throw Error('Android app view unavailable')}
  else{
   b=await chromium.launch({executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--disable-background-networking','--disable-component-update']});
   p=await b.newPage({viewport:{width:390,height:798},hasTouch:true,isMobile:true,deviceScaleFactor:1,acceptDownloads:true,...opts})
  }
  p.setDefaultTimeout(30000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('page error',e.stack?.slice(0,690))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,240))}});
  if(!attached)await open(p);else await ready(p);
  await fn(p,b);
  assert.deepEqual(errors,[]);
  console.log('PASS',path.basename(process.argv[1]))
 }catch(e){
  console.error(e.stack?.slice(0,1400));
  if(p){
   console.error(await p.evaluate(()=>['#dialog[open]','#loading:not([hidden])','#notify:not([hidden])','#homeNote:not([hidden])'].map(k=>document.querySelector(k)?.innerText?.slice(0,360))).catch(()=>null));
   await shot(p,path.basename(process.argv[1])+'-failed').catch(()=>{})
  }
  process.exitCode=1
 }finally{if(b)await b.close()}
};
module.exports={out,open,ready,shot,click,label,box,xy,drag,sig,run,assert,path,fs};
