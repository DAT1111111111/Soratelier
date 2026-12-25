'use strict';
const {_electron:electron}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const abs=(...paths)=>path.resolve(__dirname,...paths);
const profile=fs.mkdtempSync(abs('run-gallery-'));
const dir=name=>path.join(profile,name);
const state=async ()=>page.evaluate(()=>{
 flushPaint();
 const h=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
 return {key:Gallery.key,name:P.name,layers:P.layers.map(l=>[l.name,l.canvas?h(l.canvas):null]),timing:Frames.order().times,
  mode:P.motion,canvas:h(surface),colors:Array.from($('palette').children,x=>x.dataset.color),
  prefs:Desk.prefs,favorite:Pigment.favorite('pen')}
});
let app,page;
const errors=[];
async function start(){
 app=await electron.launch({executablePath:require('../windows/node_modules/electron'),
 args:[abs('host.cjs')],env:{...process.env,SORATELIER_TEST:profile,SORATELIER_PACKED_TEST:'1'},timeout:60000});
 page=await app.firstWindow({timeout:60000});
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.waitForFunction(()=>document.getElementById('loading')?.hidden&&typeof P!=='undefined'&&!!P?.film,null,{timeout:60000,polling:90});
 await app.evaluate(()=>{global.__soraTest.answer=1})
}
async function close(){
 const done=app.waitForEvent('close',{timeout:35000});await app.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()}).catch(()=>{});await done;app=null
}
const manualClose=async()=>app.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()});
(async()=>{
 try{
  await start();
  await page.evaluate(async()=>{
   const painted=(name,color,x)=>{
    const cn=canvas(280,180),ctx=context(cn);
    ctx.fillStyle=color;ctx.fillRect(x,45,70,70);return {...layer(name,cn),hold:1}
   };
   const first=painted('Pose 1','#315450',45),second=painted('Pose 2','#8a22ff',116);second.visible=false;
   useProject({width:280,height:180,name:'Mưa rào',active:0,background:'#ffffff',layers:[first,second]},true);
   Desk.setFinger(false);Desk.setPressure(false);
   $('presetName').click();$('favorite-pen').click();closePop();
   setColor('#77bfff');$('saveColor').click();setColor('#235454');$('saveColor').click();
   if(!await Gallery.autosave(true)){await StudioFiles.encode(P,true);throw Error('Initial write failed')}
  });
  const a=await state();assert.deepEqual(a.colors,['#77bfff','#235454']);assert(a.favorite&&!a.prefs.pressure);
  await page.evaluate(async()=>{
   const change=n=>structure(()=>{A().hold=n});
   change(2);const first=Gallery.autosave(true);change(3);
   await Promise.all([first,Gallery.autosave(true)]);Frames.step(1);
   structure(()=>{A().hold=4;P.motion={...P.motion,mode:'bounce',fps:10,tint:51}})
  });
  const changed=await state();assert.deepEqual(changed.timing,[0,300,700]);
  await close();await start();
  assert.deepEqual(await state(),changed);console.log('PASS edits during autosave, immediate close, frame timing, pixels, palette, pen preferences and favorite across full restart');
  const preventWrite=await page.evaluate(async()=>{
    const put=IDBObjectStore.prototype.put;
    window.restoreWrites=()=>{IDBObjectStore.prototype.put=put};
    IDBObjectStore.prototype.put=function(...args){
      if(this.name==='art')throw new DOMException('Test profile full','QuotaExceededError');
      return put.apply(this,args)
    };
    structure(()=>{P.name='Mưa rào 2';A().hold=6});
    const saved=await Gallery.autosave(true);
    const cards=await Gallery.cards();
    return {saved,name:cards[0].name,dirty,notice:savedLabel}
  });
  assert.deepEqual(preventWrite,{saved:false,name:changed.name,dirty:true,notice:'Save to file'});
  await manualClose();await page.waitForFunction(()=>dialog.open&&dialog.innerText.includes('Autosave did not finish'));
  await page.evaluate(()=>dialog.close());
  await page.evaluate(()=>Gallery.home());await page.waitForSelector('#copyBeforeLeave');
  await page.locator('#copyBeforeLeave').click();
  assert(await page.evaluate(()=>dialog.open&&dirty&&!Gallery.visible()));
  await page.evaluate(()=>dialog.close());
  const newer=await state();assert.deepEqual(newer.timing,[0,300,900]);
  await app.evaluate(()=>{global.__soraTest.save='Mưa rào 2.sora'});
  assert(await page.evaluate(()=>saveFile('sora',true)));
  assert(fs.statSync(dir('Mưa rào 2.sora')).size>1000);
  await close();await start();
  assert.deepEqual(await state(),changed);
  console.log('PASS failed write rolled back metadata, protected unsaved edits on close, canceled save and preserved the earlier gallery entry');
  await app.evaluate(()=>{global.__soraTest.open='Mưa rào 2.sora'});
  await page.evaluate(()=>nativeOpen());
  const disk=await state();assert.deepEqual({...disk,key:newer.key},newer);assert.notEqual(disk.key,newer.key);
  await close();await start();assert.deepEqual(await state(),disk);
  const cards=await page.evaluate(()=>Gallery.cards().then(a=>a.map(x=>x.name)));
  assert.deepEqual(cards,['Mưa rào 2','Mưa rào']);
  await close();assert.deepEqual(errors,[]);
  console.log('PASS Unicode rescue .sora restored all subsequent changes, separate paintings survived restart')
 }finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
})().catch(e=>{console.error(e.stack.slice(0,1700));process.exitCode=1})
