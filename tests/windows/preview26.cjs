const {_electron:electron}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const here=f=>path.resolve(__dirname,f),run=fs.mkdtempSync(here('run-preview-'));
(async()=>{
 const app=await electron.launch({
  executablePath:require('../windows/node_modules/electron'),
  args:[here('host.cjs')],env:{...process.env,SORATELIER_TEST:run,SORATELIER_PACKED_TEST:'1'},timeout:70000
 });
 try{
  const p=await app.firstWindow({timeout:60000}),errors=[];
  p.setDefaultTimeout(35000);p.on('pageerror',e=>errors.push(e.message));
  await p.waitForFunction(()=>document.getElementById('loading')?.hidden&&typeof P==='object'&&!!P?.film,null,{timeout:60000,polling:80});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1440,900));
  console.log('Native viewport',await p.evaluate(()=>[innerWidth,innerHeight]));
  const capture=async name=>{
    const file=here('../test-output/'+name+'.png');
    const png=await app.evaluate(async({BrowserWindow})=>{
     const view=BrowserWindow.getAllWindows()[0];
     const opts={stayHidden:true,stayAwake:true};
     await view.webContents.capturePage(undefined,opts);
     await new Promise(resolve=>setTimeout(resolve,220));
     const image=await view.webContents.capturePage(undefined,opts);
     if(image.isEmpty())throw Error('Empty frame');
     return image.toPNG().toString('base64')
    });fs.writeFileSync(file,Buffer.from(png,'base64'))
  };

  await p.evaluate(()=>Gallery.home());await p.locator('#sampleLantern').click();
  await p.waitForFunction(()=>P.name==='Lantern Ferry'&&LayerFX.active(A())&&!busy);
  await p.evaluate(async()=>{
    await Gallery.autosave(true);flushPaint();StudioKit.commit(StudioKit.merge(StudioKit.starter()));
    const a=$('paletteList');
    a.value='0';a.dispatchEvent(new Event('change',{bubbles:true}));
    if(a.selectedOptions[0]?.textContent!=='Lantern Ferry')throw Error('Wrong palette');
    setColor('#ffcf7a');choosePreset('pen',customBrushes[0]);fit();scrollActive()
  });
  await p.waitForFunction(()=>$('notify').hidden&&$('palette').childElementCount===9);
  const metrics=await p.evaluate(()=>[P.layers.length,LayerFX.active(A()),customBrushes.length,Device.desktop,savedLabel]);
  assert.deepEqual(metrics,[10,true,6,true,'Autosaved']);await p.mouse.move(0,0);
  await p.waitForTimeout(750);await capture('packed-ferry');
  await p.evaluate(()=>{chooseLayer(7); ColorStudio.effects()});
  await p.waitForFunction(()=>!!$('fxPreview')&&dialog.open);
  await p.waitForTimeout(380);await capture('packed-light');await p.locator('#cancel').click();
  await p.evaluate(()=>Gallery.home());
  await p.waitForFunction(()=>Gallery.visible()&&document.querySelectorAll('.projectItem').length>0);
  await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('#gallery img'),i=>i.decode())));
  await capture('packed-gallery26');
  assert.deepEqual(errors,[]);console.log('PASS 2.6 packaged preview',metrics);
 }finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
