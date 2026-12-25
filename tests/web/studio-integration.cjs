const { chromium }=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'});
 const page=await browser.newPage({viewport:{width:1560,height:1040},acceptDownloads:false});
 page.setDefaultTimeout(3600);const errors=[],bugs=[],net=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 const click=id=>page.locator('#'+id).click(),key=shortcut=>page.keyboard.press(shortcut);
 const next=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const palette=h=>page.locator('[data-color="'+h+'"]').click();
 let viewport;
 async function blank(){
   await key('Control+n');await page.locator('#accept').waitFor({state:'visible'});
   if((await page.locator('#accept').innerText())==='Replace')await click('accept');
   await page.locator('#newW').fill('640');await page.locator('#newH').fill('480');await page.locator('#transparent').check();
   await click('accept');await next();
   viewport=await page.locator('#surface').boundingBox();
   assert.equal((await page.locator('#surface').evaluate(c=>c.width)),640);
   assert.equal((await page.locator('#surface').evaluate(c=>c.height)),480);
   assert.equal((await measure()).n,0);
 }
 const coord=(x,y)=>[viewport.x+x/640*viewport.width,viewport.y+y/480*viewport.height];
 async function drag(x0,y0,x1,y1,steps=12){
   await page.mouse.move(...coord(x0,y0));await page.mouse.down();
   await page.mouse.move(...coord(x1,y1),{steps});await page.mouse.up();await next()
 }
 async function tap(x,y){await page.mouse.click(...coord(x,y));await next()}
 async function pixel(x,y){return page.locator('#surface').evaluate((c,[x,y])=>[...c.getContext('2d').getImageData(x,y,1,1).data],[x,y])}
 async function measure(x=0,y=0,w=640,h=480){
   return page.locator('#surface').evaluate((c,[x,y,w,h])=>{
      const b=c.getContext('2d').getImageData(x,y,w,h).data;
      let n=0,hash=1776,alpha=3707,peak=0,levels=new Set();
      for(let j=0;j<b.length;j+=4){
        const a=b[j+3];if(a)n++;peak=Math.max(peak,a);levels.add(a);alpha=Math.imul(alpha^a,16777619);
        for(let k=0;k<4;k++)hash=Math.imul(hash^b[j+k],16777619);
      }
      return {n,hash,alpha,peak,levels:levels.size}
   },[x,y,w,h]);
 }
 async function brush(name){await click('tool-brush');await click('presetName');await click('preset-'+name);await next()}
 async function undo(){await key('Control+z');await next()}
 async function redo(){await key('Control+Shift+z');await next()}
 async function expectFrame(m,msg){assert.deepEqual(await measure(),m,msg)}
 const count=()=>page.locator('#stack .layer[data-index]').count();
 async function bottom(){await page.locator('#stack .layer[data-index="0"]').click();await next()}
 try{
  await page.goto(pathToFileURL(path.resolve(__dirname,'../Soratelier.html')).href);
  await page.locator('#loading').waitFor({state:'hidden'});await next();
  await blank();
  console.log('blank',viewport);
  await palette('#5076ed');
  const brushes={};let i=0;
  for(const name of ['pen','ink','pencil','marker','airbrush']){
   const y=55+90*i++,before=await measure();
   await brush(name);await drag(95,y,382,y,18);
   const after=await measure(),band=await measure(66,y-31,343,62),atStart=await pixel(98,y),atEnd=await pixel(381,y);
   assert(after.n>before.n&&band.n>500,'empty '+name);assert(atStart[3]>0&&atEnd[3]>0,'endpoint '+name);
   await undo();await expectFrame(before,'undo '+name);await redo();await expectFrame(after,'redo '+name);
   brushes[name]={peak:band.peak,count:band.n,levels:band.levels};console.log(name,brushes[name]);
  }
  await page.screenshot({path:path.resolve(__dirname,'fivebrushes.png')});
  const preErase=await measure();await click('tool-eraser');await drag(200,38,200,80);
  assert.equal((await pixel(200,55))[3],0,'eraser center');assert.equal((await pixel(248,55))[3],255,'eraser neighbor');
  const erased=await measure();await undo();await expectFrame(preErase,'eraser undo');await redo();await expectFrame(erased,'eraser redo');
  await brush('pen');await click('alphaLock');await palette('#f46366');await drag(301,25,301,94);
  let lock=await measure();assert.equal(lock.alpha,erased.alpha);assert.deepEqual(await pixel(301,55),[244,99,102,255]);assert.equal((await pixel(301,35))[3],0);
  await click('tool-eraser');await drag(301,25,301,94);await expectFrame(lock,'locked erase');await click('alphaLock');
  console.log('eraser/alpha lock ok');
  await brush('pen');await click('newLayer');assert.equal(await count(),2);await click('clip');await palette('#47bc86');
  await drag(351,28,351,90);
  const clipped=await measure();assert.equal(clipped.alpha,lock.alpha);assert.equal((await pixel(351,33))[3],0,'clip outside');assert.deepEqual(await pixel(351,55),[71,188,134,255]);
  await click('clip');await next();assert.deepEqual(await pixel(351,33),[71,188,134,255]);await click('clip');await next();await expectFrame(clipped,'reclip');
  console.log('clipping ok');
  await blank();let empty=await measure();
  await brush('pen');await palette('#5076ed');await drag(70,82,500,82);const s0=await measure();
  await click('newLayer');await palette('#f46366');await drag(170,25,170,350);const s1=await measure();
  await bottom();await palette('#47bc86');await drag(40,225,320,225);const s2=await measure();
  assert.deepEqual(await pixel(170,225),[244,99,102,255]);assert.deepEqual(await pixel(250,225),[71,188,134,255]);
  for(const [frame,num] of [[s1,2],[s0,2],[s0,1],[empty,1]]){await undo();assert.equal(await count(),num);await expectFrame(frame,'cross undo')}
  for(const [frame,num] of [[s0,1],[s0,2],[s1,2],[s2,2]]){await redo();assert.equal(await count(),num);await expectFrame(frame,'cross redo')}
  console.log('cross-layer undo/redo ok');
  await click('tool-select');await drag(360,239,530,380);
  assert(await page.locator('#selection').isVisible(),'selection visible');
  await brush('pen');await palette('#985de2');await drag(330,282,570,282);
  const selected=await measure();
  for(const x of [334,347,540,568])assert.equal((await pixel(x,282))[3],0,'paint outside '+x);
  for(const x of [367,406,513])assert.deepEqual(await pixel(x,282),[152,93,226,255]);
  await undo();await expectFrame(s2,'selection undo');await redo();await expectFrame(selected,'selection redo');
  await palette('#ffac55');await click('tool-bucket');await tap(375,315);
  const filled=await measure();
  assert.deepEqual(await pixel(521,372),[255,172,85,255]);
  for(const [x,y] of [[543,335],[381,398],[416,255],[337,307]])assert.equal((await pixel(x,y))[3],0,'fill leak '+x+' '+y);
  await undo();await expectFrame(selected,'bucket undo');await redo();await expectFrame(filled,'bucket redo');
  console.log('selection/contiguous fill ok');
  await brush('pen');await drag(580,175,600,175);await expectFrame(filled,'stroke completely outside selection');
  await undo();
  if((await measure()).hash===filled.hash){bugs.push('Out-of-selection stroke consumed Undo even though no pixels changed');await undo()}
  await expectFrame(selected,'post empty undo');await redo();await expectFrame(filled,'post empty redo');
  await key('Control+d');await next();assert.equal(await page.locator('#selection').isVisible(),false);
  await click('tool-bucket');await palette('#28acc2');await tap(25,475);
  assert.deepEqual(await pixel(552,300),[40,172,194,255]);assert.deepEqual(await pixel(375,315),[255,172,85,255]);assert.deepEqual(await pixel(170,225),[244,99,102,255]);
  console.log('deselect/fill ok');
  await page.screenshot({path:path.resolve(__dirname,'selection.png')});
  console.log({network:net,errors,bugs});
  assert.equal(errors.length,0);assert.equal(net.length,0);
 }catch(e){
   console.log('failure',errors,await page.locator('#dialog').innerText().catch(()=>''));await page.screenshot({path:path.resolve(__dirname,'bad.png')});throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
