'use strict';
const {run,assert,slide,snap,save,stroke,file}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(25000);
 const key=k=>p.keyboard.press(k),click=id=>p.locator('#'+id).click(),ev=(f,a)=>p.evaluate(f,a);
 const back=()=>key('Control+z'),forward=()=>key('Control+y');
 const probe=()=>ev(()=>{
   flushPaint();const crc=c=>c?IPV.crc(context(c).getImageData(0,0,c.width,c.height).data):null;
   return {art:crc(surface),data:P.layers.map(l=>[l.name,l.depth??0,!!l.folder,!!l.mask,!!l.maskDisabled,l.visible,l.opacity,crc(l.canvas),crc(l.mask)]),
     i:P.active,mask:LayerStack.isMask(),history:undoList.length,frames:P.film.frames.length}
 });
 const more=async label=>{await click('layerMenu');await p.locator('#popover').getByRole('button',{name:label,exact:true}).click()};
 const option=async label=>{await p.locator('#popover').getByRole('button',{name:label,exact:true}).click()};
 const layer=i=>p.locator('#stack .layer[data-index="'+i+'"] .lname').click();
 await ev(()=>{
   const w=500,h=360;
   const solid=(n,c)=>{const o=layer(n,canvas(w,h));context(o.canvas).fillStyle=c;context(o.canvas).fillRect(0,0,w,h);return o};
   const layers=[solid('Sky','#3275d9'),solid('Sand','#eece66')];
   useProject({name:'Tide pool',width:w,height:h,active:1,layers,background:null},false)
 });
 const initial=await probe();
 await key('Control+g');const grouped=await probe();assert.equal(grouped.i,2);assert.equal(grouped.data[1][1],1);
 assert.equal(grouped.art,initial.art);assert.equal(grouped.data[2][2],true);
 await click('newLayer');let state=await probe();assert.equal(state.i,2);assert.equal(state.data[2][1],1);
 await key('Control+g');state=await probe();assert.equal(state.data[2][1],2);assert.equal(state.data[3][2],true);
 await key('Control+Shift+g');assert.equal((await probe()).data.length,4);
 await back();assert.equal((await probe()).data.length,5);await forward();
 await layer(2);await click('delete');assert.equal((await probe()).data.length,3);
 await p.locator('.folderRow .fold').click();assert.equal(await p.locator('#stack [data-index]').count(),2);
 assert.equal((await probe()).art,initial.art);
 await p.locator('.folderRow .fold').click();assert.equal(await p.locator('#stack [data-index]').count(),3);
 await layer(2);await click('locked');await layer(1);await key('b');await stroke(p,[[.23,.3],[.72,.6]]);
 assert.equal((await probe()).art,initial.art);await layer(2);await click('locked');
 await click('newMask');assert((await probe()).mask);await click('maskBlack');
 await slide(p,'brushSize',62);await slide(p,'brushAlpha',100);
 await stroke(p,[[.12,.46],[.84,.46]]);const black=await probe();
 assert.notEqual(black.art,initial.art);assert.equal(black.data[1][7],initial.data[1][7]);assert(black.data[2][8]);
 assert.deepEqual(await ev(()=>Array.from(context(surface).getImageData(241,166,1,1).data)),[50,117,217,255]);
 await click('maskWhite');await stroke(p,[[.46,.2],[.46,.65]]);
 const white=await probe();assert.notEqual(white.art,black.art);assert.deepEqual(await ev(()=>Array.from(context(surface).getImageData(231,166,1,1).data)),[238,206,102,255]);
 await back();assert.equal((await probe()).art,black.art);await forward();assert.equal((await probe()).art,white.art);
 await click('newMask');await slide(p,'maskDensity',43);await key('Escape');
 const faint=await probe();assert.notEqual(faint.art,white.art);assert.notEqual(faint.art,initial.art);
 await p.locator('#maskThumb2').click({modifiers:['Shift']});assert.equal((await probe()).art,initial.art);assert((await probe()).data[2][4]);
 await p.locator('#maskThumb2').click({modifiers:['Shift']});assert.equal((await probe()).art,faint.art);
 await click('newMask');await option('Invert mask');const inverse=await probe();assert.notEqual(inverse.art,faint.art);
 await back();assert.equal((await probe()).art,faint.art);
 await layer(1);await key('a');await stroke(p,[[.09,.22],[.58,.13],[.8,.51],[.42,.84],[.12,.57],[.09,.22]]);
 assert(await ev(()=>!!sel?.mask));await click('newMask');const both=await probe();
 assert(both.mask&&both.data[1][8]);assert.notEqual(both.art,faint.art);assert.equal(both.data[1][7],initial.data[1][7]);
 await snap(p,'layered-mask');
 await click('newMask');await option('Select from mask');assert(await ev(()=>!!sel?.mask));await key('Control+d');
 await click('newMask');await option('Apply mask');const baked=await probe();assert.equal(baked.art,both.art);assert(!baked.data[1][3]);
 await back();assert.equal((await probe()).art,both.art);
 await click('newMask');await option('Delete mask');assert.equal((await probe()).art,faint.art);await back();
 await click('maskDone');await layer(2);await key('Control+j');const duplicate=await probe();
 assert.equal(duplicate.data.length,5);assert.equal(duplicate.data[4][8],duplicate.data[2][8]);
 await ev(()=>{if(P.layers[3].canvas===P.layers[1].canvas||P.layers[3].mask===P.layers[1].mask||P.layers[4].mask===P.layers[2].mask)throw Error('Duplicate shared storage')});
 await back();assert.equal((await probe()).art,both.art);
 await click('newFolder');assert.equal((await probe()).data.length,4);
 await p.locator('[data-index="2"] .lname').dragTo(p.locator('[data-index="3"] .lname'));
 assert.deepEqual((await probe()).data.map(l=>l[1]),[0,2,1,0]);
 await more('Move out of folder');assert.equal((await probe()).data.filter(l=>l[1]===2).length,0);
 await back();assert.deepEqual((await probe()).data.map(l=>l[1]),[0,2,1,0]);
 await click('maskThumb2');const ready=await probe();
 await save(p,()=>key('Control+s'),'stack.sora');
 const round=await ev(async()=>{
   clearTimeout(saveTimer);await StudioFiles.saveLocal(P,true);
   const saved=await StudioFiles.loadLocal();
   const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
   const before=crc(surface),after=crc(compositeProject(saved));
   if(!saved.editMask||saved.layers[1].depth!==2||!saved.layers[1].mask||!saved.layers[2].mask||saved.layers[2].maskDensity!==.43)throw Error('Lost hierarchy');
   if(saved.film.frames.length!==P.film.frames.length)throw Error('Replay changed');
   useProject(saved,false);return {before,after}
 });
 assert.equal(round.before,round.after);const restored=await probe();assert.deepEqual(restored.data,ready.data);assert(restored.mask);
 await click('maskDone');await click('merge');assert.equal((await probe()).data.length,3);
 await back();assert.deepEqual((await probe()).data,ready.data);
 await click('navCanvas');await option('Resize painting');await p.fill('#newW','300');await p.fill('#newH','200');await click('accept');
 assert(await ev(()=>P.width===300&&P.layers[1].mask.width===300&&P.layers[2].mask.height===200&&P.layers[0].canvas.width===300));
 await back();assert.deepEqual((await probe()).data,ready.data);
 console.log('Nested folders, UI drag, collapse, masks on layers and folders, selection, density, toggle, invert, apply, locks, duplicate, merge, save, autosave, resize, undo and redo passed')
});
