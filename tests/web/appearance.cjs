'use strict';
// Run on the prepared offline page and the actual page embedded in the APK.
const {file,build,launch,go,stroke,assert,fs}=require('./kit.cjs');
const key='Soratelier.appearance';
const current=p=>p.evaluate(()=>{
  const {theme,mode,accent,space}=document.documentElement.dataset;
  const style=getComputedStyle(document.documentElement);
  const color=document.querySelector('meta[name="theme-color"]').content;
  return [theme,mode,accent,space,style.colorScheme,color];
});
async function check(p,theme,mode,accent='iris',space='dots'){
  assert.deepEqual(await current(p),[theme,mode,accent,space,theme,theme==='dark'?'#1c1e29':'#ffffff']);
}
// Compare the exact PNG encoding as well as raw pixels, layer data and editing state.
async function snapshot(p){
  return p.evaluate(()=>{
    flushPaint();
    const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
    window.beforeAppearance={
      png:surface.toDataURL('image/png'),exported:compositeProject(P).toDataURL('image/png'),
      state:[P.name,revision,P.film.frames.length,P.layers.length,crc(surface),crc(A().canvas)]
    };
    return window.beforeAppearance.state;
  });
}
async function unchanged(p){
  const result=await p.evaluate(()=>{
    flushPaint();
    const old=window.beforeAppearance;
    const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
    const now=[P.name,revision,P.film.frames.length,P.layers.length,crc(surface),crc(A().canvas)];
    return [old.png===surface.toDataURL('image/png'),old.exported===compositeProject(P).toDataURL('image/png'),
      JSON.stringify(now)===JSON.stringify(old.state),[surface,$('paper')].every(c=>getComputedStyle(c).filter==='none')];
  });
  assert.deepEqual(result,[true,true,true,true]);
}
async function exportImage(p,type){
  const [download]=await Promise.all([
    p.waitForEvent('download',{timeout:30000}),
    p.evaluate(type=>saveFile(type),type)
  ]);
  const bytes=fs.readFileSync(await download.path());
  await download.delete();
  assert.ok(bytes.length>100);
  if(type==='jpg')assert.equal(bytes.readUInt16BE(0),0xffd8);
  else assert.equal(bytes.toString('ascii',1,4),'PNG');
  return bytes;
}
async function interactive(browser,mobile){
  const viewport=mobile?{width:360,height:780}:{width:1280,height:780};
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,colorScheme:'dark'});
  const source=mobile?file('../android/build/index.html'):build;
  const click=sel=>p.locator(sel)[mobile?'tap':'click']();
  const errors=[];
  p.setDefaultTimeout(9500);
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await go(p,source);
    await check(p,'dark','system');
    // A system change takes effect without reopening or saving the painting.
    await p.emulateMedia({colorScheme:'light'});
    await p.waitForFunction(()=>document.documentElement.dataset.theme==='light');
    await check(p,'light','system');
    if(!mobile)await click('#myPaintings');
    await click('#homeTheme');
    await check(p,'dark','dark');
    assert.equal(await p.locator('#homeTheme').getAttribute('aria-label'),'Switch to light mode');
    await click('#homeSettings');
    assert.equal(await p.locator('#look-dark').getAttribute('aria-pressed'),'true');
    await click('#look-system');await check(p,'light','system');
    await click('#accept');
    await click('#sampleLantern');
    await p.waitForFunction(()=>P?.name==='Lantern Ferry'&&!busy);
    const original=await snapshot(p);
    const downloads=new Map();
    for(const type of ['png','alpha','layer','jpg'])downloads.set(type,await exportImage(p,type));
    await click('#themeSwitch');await check(p,'dark','dark');
    await p.keyboard.press('Control+Shift+L');await check(p,'light','light');
    await p.emulateMedia({colorScheme:'dark'});
    await check(p,'light','light');
    await click(mobile?'#mobileMenu':'#navCanvas');
    const menu=p.locator('#popover button').filter({hasText:/^Appearance$/});
    if(mobile)await menu.tap();else await menu.click();
    await click('#look-system');await check(p,'dark','system');
    await p.keyboard.press('Control+Shift+L');await check(p,'dark','system');
    for(const mode of ['dark','light']){
      await click('#look-'+mode);
      for (const accent of ['ocean','jade','orchid','rose','amber','iris']){
        await click('#look-'+accent);
        await check(p,mode,mode,accent);
        const v=await p.evaluate(()=>{
          const node=document.querySelector('.currentAccent');
          // Resolve color-mix and sRGB values through the browser color parser.
          const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
          function lum(color){
            g.fillStyle=color;g.fillRect(0,0,1,1);
            const [r,gc,b]=Array.from(g.getImageData(0,0,1,1).data).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
            return r*.2126+gc*.7152+b*.0722;
          }
          const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
          const panel=getComputedStyle($('dialog')).backgroundColor;
          const action=getComputedStyle($('accept'));
          const chosen=getComputedStyle(document.querySelector('.themeOptions [aria-pressed=true]'));
          return [node.textContent.toLowerCase(),document.querySelectorAll('[data-appearance-option][aria-pressed=true]').length,
            ratio(getComputedStyle(node).color,panel),ratio(action.color,action.backgroundColor),ratio(chosen.color,chosen.backgroundColor)];
        });
        assert.equal(v[0],accent);assert.equal(v[1],3);
        assert.ok(v.slice(2).every(r=>r>=4.5),JSON.stringify([mode,v]));
      }
    }
    await click('#look-plain');
    assert.equal(await p.locator('#stage').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
    await click('#look-gray');
    assert.equal(await p.locator('#stage').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(128, 128, 128)');
    await click('#look-rose');await click('#look-dark');
    await check(p,'dark','dark','rose','gray');
    for(const [width,height] of (mobile?[[320,568],[568,278],[750,342],[800,1060]]:[[740,540],[1024,650],[1440,900]])){
      await p.setViewportSize({width,height});
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('#dialog,#dialog .body,.appearanceSet,.appearanceSet button,.optionLabel')].filter(e=>{
        const r=e.getBoundingClientRect();
        return r.width&&(r.left<-.5||r.right>innerWidth+.5||e.scrollWidth>e.clientWidth+3);
      }).map(e=>e.id||e.className));
      assert.deepEqual(overflow,[]);
    }
    await p.setViewportSize(viewport);
    await click('#accept');
    await unchanged(p);
    for(const [type,data] of downloads)assert.ok(data.equals(await exportImage(p,type)),type+' changed across themes');
    console.log('Same downloaded bytes in light and dark',Array.from(downloads,([kind,b])=>kind+' '+b.length));
    if(!mobile){
      await click('#appearanceOptions');await click('#look-dots');await click('#accept');
      await stroke(p,[[.45,.48],[.53,.56],[.65,.48]]);
      await p.waitForFunction(rev=>revision!==rev,original[1]);
      assert.notEqual(await p.evaluate(()=>surface.toDataURL()===window.beforeAppearance.png),true);
      await click('#themeSwitch');
      await p.keyboard.press('Control+z');
      await p.waitForFunction(()=>surface.toDataURL()===window.beforeAppearance.png);
      await click('#themeSwitch');
    }
    const space=mobile?'gray':'dots';
    await check(p,'dark','dark','rose',space);
    await p.emulateMedia({colorScheme:'light'});
    await p.reload();await p.waitForFunction(()=>$('loading').hidden);
    await check(p,'dark','dark','rose',space);
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),{mode:'dark',space,accent:'rose'});
    await p.evaluate(k=>localStorage.setItem(k,'{"mode":"__proto__","accent":"constructor","space":4}'),key);
    await p.reload();await p.waitForFunction(()=>$('loading').hidden);
    await check(p,'light','system');
    assert.deepEqual(errors,[]);
    console.log('PASS',mobile?'Android':'desktop','themes, accent contrast, viewport, persistence, unchanged PNG and paint data',original);
  }catch(e){
    console.error(await current(p).catch(()=>[]),errors);
    await p.screenshot({path:file('appearance-failure.png')}).catch(()=>{});
    throw e;
  }finally{await p.close()}
}
async function fallback(browser){
  const p=await browser.newPage({colorScheme:'dark'});
  await p.addInitScript(k=>{
    const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
    Storage.prototype.getItem=function(name){return name===k?'malformed':get.call(this,name)};
    Storage.prototype.setItem=function(name,v){if(name===k)throw new DOMException('Unavailable');set.call(this,name,v)};
  },key);
  await go(p);
  await check(p,'dark','system');
  await p.click('#themeSwitch');await check(p,'light','light');
  await p.click('#appearanceOptions');
  assert.match(await p.textContent('.appearanceState'),/session only/);
  await p.close();
  console.log('PASS unavailable or corrupt settings');
}
(async()=>{
  const browser=await launch();
  try{
    for (const mobile of [false,true])await interactive(browser,mobile);
    await fallback(browser);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
