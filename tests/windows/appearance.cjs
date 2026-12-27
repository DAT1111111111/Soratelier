'use strict';
// Uses the same sandboxed preload as the portable build and a private test profile.
const {_electron:electron}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const here=f=>path.resolve(__dirname,f);
const profile=fs.mkdtempSync(here('run-appearance-'));
const errors=[];
let app,page;
async function start(){
  app=await electron.launch({executablePath:require('../windows/node_modules/electron'),
    args:[here('host.cjs')],env:{...process.env,SORATELIER_TEST:profile},timeout:70000});
  page=await app.firstWindow({timeout:60000});
  page.setDefaultTimeout(30000);
  // Remove the harness's default Light override so Chromium reads Windows.
  await page.emulateMedia({colorScheme:null});
  page.on('pageerror',e=>errors.push(e.message));
  await page.waitForFunction(()=>document.getElementById('loading')?.hidden&&!!P?.film&&!busy,null,{timeout:60000,polling:90});
  assert.equal(await app.evaluate(({app})=>app.getPath('userData')),path.join(profile,'profile'));
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1440,900));
  await page.waitForFunction(()=>innerWidth===1440&&innerHeight===900);
}
async function capture(name){
  await page.mouse.move(0,0);
  await page.waitForFunction(()=>$('notify').hidden&&!document.documentElement.classList.contains('changingAppearance'));
  const png=await app.evaluate(async({BrowserWindow})=>{
    const view=BrowserWindow.getAllWindows()[0],opts={stayHidden:true,stayAwake:true};
    await view.webContents.capturePage(undefined,opts);
    await new Promise(r=>setTimeout(r,300));
    const img=await view.webContents.capturePage(undefined,opts);
    if(img.isEmpty())throw Error('Empty preview');
    return img.toPNG().toString('base64');
  });
  fs.writeFileSync(here('../test-output/'+name+'.png'),Buffer.from(png,'base64'));
}
async function close(){
  const done=app.waitForEvent('close',{timeout:35000});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});
  await done;app=null;
}
async function check(mode,accent='iris',space='dots'){
  await page.waitForFunction(m=>document.documentElement.dataset.mode===m&&!document.documentElement.classList.contains('changingAppearance'),mode);
  const [source,systemDark,bg]=await app.evaluate(({BrowserWindow,nativeTheme})=>[
    nativeTheme.themeSource,nativeTheme.shouldUseDarkColors,BrowserWindow.getAllWindows()[0].getBackgroundColor()
  ]);
  assert.equal(source,mode);
  const theme=mode==='system'?(systemDark?'dark':'light'):mode;
  const expected=theme==='dark'?'#1c1e29':'#ffffff';
  assert.equal(bg.toLowerCase(),expected);
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme,{timeout:4000,polling:80});
  const state=await page.evaluate(()=>{
    const d=document.documentElement.dataset;
    return [d.theme,d.mode,d.accent,d.space,document.querySelector('meta[name="theme-color"]').content];
  });
  assert.deepEqual(state,[theme,mode,accent,space,expected]);
  console.log('wiring',state.join(' '));
}
const click=id=>page.locator('#'+id).click();
(async()=>{
  try{
    await start();
    await check('system');
    await click('appearanceOptions');await click('look-dark');await click('accept');
    await check('dark');
    await page.evaluate(()=>{fit();flushPaint();window.png=surface.toDataURL()});
    await capture('Soratelier-Dark');
    await click('appearanceOptions');
    await capture('Soratelier-Appearance');
    await click('look-light');await click('accept');
    await check('light');await capture('Soratelier-Light');
    assert.equal(await page.evaluate(()=>surface.toDataURL()===window.png),true);
    await page.keyboard.press('Control+Shift+L');await check('dark');
    await click('myPaintings');await page.waitForFunction(()=>!!$('sampleLantern'));
    await capture('Soratelier-Gallery');
    await click('sampleLantern');
    await page.waitForFunction(()=>P?.name==='Lantern Ferry'&&LayerFX.active(A())&&!busy);
    await page.evaluate(async()=>{await Gallery.autosave(true);flushPaint();fit()});
    await capture('Soratelier-Lantern');
    await click('appearanceOptions');await click('look-ocean');await click('look-plain');await click('accept');
    await check('dark','ocean','plain');
    await close();
    await start();
    await check('dark','ocean','plain');
    assert.equal(await page.evaluate(()=>P.name),'Lantern Ferry');
    await page.evaluate(()=>window.soraDesktop.appearance('invalid'));
    await check('dark','ocean','plain');
    await click('appearanceOptions');await click('look-system');await click('accept');
    await check('system','ocean','plain');
    assert.deepEqual(errors,[]);
    await close();
    console.log('PASS native title bar theme, exact PNG, relaunch, profile, gallery and automatic mode');
  }finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
})().catch(e=>{console.error(e);process.exitCode=1});
