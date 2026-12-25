'use strict';
const {chromium}=require(process.env.SORA_PLAYWRIGHT||process.env.PLAYWRIGHT||'playwright-core');
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const out=path.resolve(__dirname,'../test-output');fs.mkdirSync(out,{recursive:true});
const browserPath=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
async function test(b,mobile){
 const id=mobile?'android':'desktop',errors=[];
 const p=await b.newPage({viewport:mobile?{width:360,height:720}:{width:1350,height:830},hasTouch:true,isMobile:mobile,deviceScaleFactor:1,acceptDownloads:true});
 p.setDefaultTimeout(7000);
 const ev=s=>p.evaluate(s);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 const html=path.resolve(__dirname,mobile?'../android/build/index.html':'../Soratelier.html');
 const snap=async n=>p.screenshot({path:path.join(out,id+'-'+n+'.png')});
 const tick=()=>ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
 const click=async css=>p.locator(css).first().click();
 const slide=(id,n)=>p.locator('#'+id).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},n);
 const visible=async name=>{
   await tick();await snap(name);
   const report=await ev('(()=>{let d=dialog.getBoundingClientRect(),b=$("accept").getBoundingClientRect(),s=dialog.querySelector(".studioSettings");return [d.left,d.top,d.right-innerWidth,d.bottom-innerHeight,b.bottom-d.bottom,s?s.scrollWidth-s.clientWidth:0]})()');
   console.log(id,name,report);assert.ok(report.slice(0,2).every(n=>n>=-1)&&report.slice(2).every(n=>n<2));
 };
 try{
 await p.goto(pathToFileURL(html).href);await p.waitForFunction(()=>document.querySelector('#loading')?.hidden);
 await ev('useProject({name:"Snowdrop",width:256,height:192,layers:[layer("Flower",canvas(256,192))],active:0,background:null},true)');
 await ev('(()=>{const g=context(A().canvas);g.fillStyle="#4b9dd4"; g.fillRect(50,55,110,90);g.beginPath();g.arc(160,70,34,0,7);g.fillStyle="#ff8055";g.fill();invalidateLayer(A().canvas);updateUI()})()');
 await p.keyboard.press('Control+Shift+f');await p.selectOption('#fxStyle','Sticker');await visible('style');
 await click('#fxZoom');assert.equal(await ev('$("fxZoom").textContent'),'2×');await click('#fxZoom');await click('#fxZoom');
 await click('[data-fx=curve]');await click('#curveGraph');await visible('curve');
 await click('[data-fx=map]');await click('#stopAdd');await slide('fx-amount',54);await visible('map');
 await click('#cancel');assert.equal(await ev('!!A().fx'),false);
 await ev('ColorStudio.effects()');await p.selectOption('#fxStyle','Sticker');await click('#accept');
 assert.equal(await ev('LayerFX.active(A())'),true);
 assert.deepEqual(await ev('[A().canvas,surface].map(c=>context(c).getImageData(46,75,1,1).data[3])'),[0,255]);
 assert.equal(await ev('travel(true);!!A().fx'),false);assert.equal(await ev('travel(false);!!A().fx'),true);
 await ev('setTool("gradient");ColorStudio.gradient()');await click('#stopAdd');await slide('stopPosition',32);await slide('stopOpacity',42);
 await p.locator('.gradientStudio .segments button').nth(1).click();
 await p.fill('.studioName','Ice lake');await click('#gradientSave');await visible('gradient');await click('#accept');
 assert.deepEqual(await ev('[Gradients.options.type,Gradients.saved[0].name,Gradients.options.stops[1][0],Gradients.options.stops[1][2]]'),['radial','Ice lake',32,42]);
 await ev('setTool("bucket");SmartFill.open()');await slide('gapSize',3);await slide('growSize',1);await visible('fill');await click('#accept');
 assert.deepEqual(await ev('[SmartFill.options.gap,SmartFill.options.grow]'),[3,1]);
 await p.keyboard.press('Control+Alt+c');await click('#cropExtend');
 await visible('crop');
 assert.deepEqual(await ev('(()=>{let c=$("cropPreview");return [...context(c).getImageData(c.width/2,c.height/2,1,1).data]})()'),[75,157,212,255]);
 await click('#accept');
 assert.deepEqual(await ev('[P.width,P.height,context(A().canvas).getImageData(82,87,1,1).data[3]]'),[320,256,255]);
 assert.deepEqual(await ev('travel(true);[P.width,P.height]'),[256,192]);
 await p.keyboard.press('Control+Shift+k');await visible('kit');
 const [d]=await Promise.all([p.waitForEvent('download'),click('#accept')]);
 assert.equal(d.suggestedFilename(),'Soratelier.sorakit');const dest=path.join(out,id+'-kit.sorakit');await d.saveAs(dest);
 await ev('Gradients.replace([]);StudioKit.open()');await p.setInputFiles('#kitFile',dest);
 await p.waitForSelector('#accept[aria-label="Add to library"]');await click('#accept');
 assert.equal(await ev('Gradients.saved[0].name'),'Ice lake');
 await ev('StudioKit.open()');await p.setInputFiles('#kitFile',dest);await p.waitForSelector('#accept[aria-label="Add to library"]');assert.equal(await ev('$("accept").disabled'),true);await click('#cancel');
 const outcome=await ev('(async()=>{let decoded=await StudioFiles.decode(await StudioFiles.encode(P));return [decoded.name,decoded.layers[0].fx.stroke.width,decoded.warnings||[]]})()');
 assert.deepEqual(outcome,['Snowdrop',6,[]]);assert.deepEqual(errors,[]);
 console.log('PASS',id)
 }catch(e){console.error(id,e.stack,await ev('typeof dialog==="object"&&dialog.innerText.slice(-300)').catch(()=>''));await snap('failure');throw e}finally{await p.close()}
}
(async()=>{const b=await chromium.launch({executablePath:browserPath,headless:true});try{for(const m of [false,true])await test(b,m)}finally{await b.close()}})().catch(e=>{process.exitCode=1});
