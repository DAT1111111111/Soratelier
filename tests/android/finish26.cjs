const {run,out,shot,click,label,drag,sig,assert,fs}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id);
 const evalp=q=>p.evaluate(q);
 const open=async (group,name)=>{await tap('mobileMenu');await tap('tab-'+group);await label(p,name)};
 const stable=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
 const inside=async title=>{
   await stable();
   const size=await p.evaluate(()=>{const b=dialog.getBoundingClientRect(),g=$('accept').getBoundingClientRect(),s=dialog.querySelector('.studioSettings');
     return [b.left,b.top,innerWidth-b.right,innerHeight-b.bottom,b.bottom-g.bottom,s?s.clientWidth-s.scrollWidth:0]});
   assert(size.every(n=>n>=-1),title+' '+JSON.stringify(size))
 };
 await tap('sampleLantern');await p.waitForFunction(()=>!Gallery.visible()&&P?.name==='Lantern Ferry');
 await shot(p,'26-study');const first=await sig(p);
 await tap('dockCreate');await label(p,'Layer effects');
 await inside('effects');await shot(p,'26-style');
 await p.locator('[data-fx=stroke]').tap();await tap('fxOn');await tap('fxCompare');await stable();await tap('fxCompare');
 await tap('cancel');assert.equal((await sig(p)).art,first.art);
 await open('File','Studio kit');await tap('kitFerry');await inside('kit');await tap('accept');
 const kit=async()=>evalp('Object.values(StudioKit.pack()).slice(2).map(v=>v.length)');
 assert.deepEqual(await kit(),[6,2,3,6]);
 if(!process.env.SORA_CDP){
   await open('File','Studio kit');const dl=p.waitForEvent('download');
   await tap('accept');await (await dl).saveAs(out('Ferry.sorakit'));assert(fs.statSync(out('Ferry.sorakit')).size>200000);
   await evalp('customBrushes=[];persistBrushes();Gradients.replace([])');
   await open('File','Studio kit');await p.setInputFiles('#kitFile',out('Ferry.sorakit'));
   await p.waitForSelector('#accept[aria-label="Add to library"]');await tap('accept');assert.deepEqual(await kit(),[6,2,3,6])
 }
 await tap('dockBrush');await tap('shelf-Saved');await tap('custom-ferry-fireflies');
 await drag(p,[[.19,.45],[.37,.36],[.56,.16],[.76,.25]]);
 assert.notEqual((await sig(p)).art,first.art);await tap('undo');assert.equal((await sig(p)).art,first.art);
 await open('Canvas','Crop & extend');await tap('cropExtend');await inside('crop');await shot(p,'26-crop');await tap('accept');
 assert.deepEqual(await evalp('[P.width,P.height]'),[1504,1024]);
 await tap('undo');assert.equal((await sig(p)).art,first.art);
 await tap('dockTools');await tap('pick-gradient');await tap('editGradient');
 await p.locator('.gradientStudio .segments button').last().tap();await tap('stopAdd');await inside('gradient');
 await p.locator('.paintChip').tap();await p.locator('.toneBox').tap();await p.fill('.studioName','River');await tap('gradientSave');await tap('accept');
 assert.deepEqual(await evalp('[Gradients.saved[0].name,Gradients.options.type]'),['River','sweep']);
 await drag(p,[[.25,.35],[.66,.77]]);assert.notEqual((await sig(p)).art,first.art);
 await tap('undo');assert.equal((await sig(p)).art,first.art);
 await tap('dockTools');await tap('pick-bucket');await tap('smartFill');await tap('fillReset');await tap('accept');
 if(!process.env.SORA_CDP){
   for(const [width,height] of [[320,568],[360,640],[414,896],[568,320],[780,360],[820,1180],[1366,768]]){
     await p.setViewportSize({width,height});
     for(const name of ['ColorStudio.effects','ColorStudio.gradient','SmartFill.open','StudioKit.open','Reframe.open']){
       await evalp(name+'()');await inside(name+' '+width);await tap('cancel')
     }
   }
 }
 console.log('PASS touch navigation, apply, cancel, undo, kit transfer, modal layouts')
});
