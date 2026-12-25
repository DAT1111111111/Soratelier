'use strict';
const {run,assert,stroke,slide,save,file,snap,fs}=require('./kit.cjs');
run(async p=>{
  p.setDefaultTimeout(25000);
  const click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k);
  const ready=()=>p.waitForFunction(()=>Workshop.current?.kind==='filters'&&!$('previewApply').disabled);
  const drag=(...pts)=>stroke(p,pts.map(([x,y])=>[x/640,y/480]),10);
  const inspect=()=>p.evaluate(()=>{
    flushPaint();
    const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
    return {pixels:crc(A().canvas),art:crc(surface),layers:P.layers.length,history:undoList.length,frames:P.film.frames.length,
      area:sel?(sel.mask?sel.mask.reduce((a,x)=>a+x,0):sel.w*sel.h):0,
      box:sel?[sel.x,sel.y,sel.w,sel.h]:null,shape:sel?.mask?IPV.crc(sel.mask):0,
      tool,mode:Marquee.state.mode,editing:Workshop.current?.kind||null}
  });
  await p.evaluate(()=>{
    const w=640,h=480,c=canvas(w,h),g=context(c);
    const sheet=layer('Underpaint',canvas(w,h));
    context(sheet.canvas).fillStyle='#ebcede';context(sheet.canvas).fillRect(0,0,w,h);
    g.fillStyle='#2257b4';g.fillRect(60,80,180,240);g.fillRect(395,100,110,200);
    g.fillStyle='#3671ca';g.fillRect(240,80,78,240);
    useProject({width:w,height:h,layers:[sheet,layer('Glaze',c)],active:1,name:'Workshop tour',background:'#ffffff'},false);
    clearTimeout(saveTimer)
  });
  const initial=await inspect();
  await key('w');assert.equal((await inspect()).tool,'wand');
  await slide(p,'wandTolerance',0);await drag([140,164]);
  assert.equal((await inspect()).area,180*240);
  await slide(p,'wandTolerance',26);assert.equal((await inspect()).area,258*240);
  const check=name=>p.locator('#opts label').filter({hasText:name}).locator('input[type=checkbox]');
  await check('Connected').uncheck();assert.equal((await inspect()).area,258*240+110*200);
  await check('All layers').uncheck();assert.equal((await inspect()).area,258*240+110*200);
  await slide(p,'wandTolerance',20);assert.equal((await inspect()).area,180*240+110*200);
  await check('Connected').check();assert.equal((await inspect()).area,180*240);
  await click('selectActions');await p.locator('#popover').getByText('Grow selection',{exact:true}).click();
  assert.deepEqual((await inspect()).box,[59,79,182,242]);
  await click('selectActions');await p.locator('#popover').getByText('Shrink selection',{exact:true}).click();
  assert.deepEqual((await inspect()).box,[60,80,180,240]);
  await key('Control+Shift+i');assert.equal((await inspect()).area,640*480-180*240);
  await key('Control+Shift+i');assert.equal((await inspect()).area,180*240);
  await click('sel-add');await drag([434,154]);assert.equal((await inspect()).area,180*240+110*200);
  await slide(p,'wandTolerance',26);assert.equal((await inspect()).area,180*240+110*200,'retains pre-click selection without drift');
  await click('sel-replace');await drag([140,164]);assert.equal((await inspect()).area,258*240);
  await key('a');assert.equal((await inspect()).tool,'lasso');await click('sel-intersect');
  await drag([26,125],[209,64],[365,155],[270,345],[125,368],[42,280],[26,125]);
  const subset=await inspect();assert(subset.area>30000&&subset.area<258*240&&subset.shape,'irregular intersection');
  await click('sel-subtract');await drag([106,146],[148,147],[155,185],[116,197],[106,146]);
  const punched=await inspect();assert(punched.area<subset.area&&punched.shape);
  assert.equal(punched.history,initial.history);assert.equal(punched.pixels,initial.pixels);
  await key('b');await drag([30,116],[92,236],[268,208],[353,171]);const painted=await inspect();
  assert.notEqual(painted.pixels,punched.pixels);
  await key('q');assert.equal((await inspect()).tool,'liquify');
  await slide(p,'brushSize',170);await slide(p,'brushAlpha',86);
  await drag([218,160],[247,188],[279,251]);const warped=await inspect();
  assert.notEqual(warped.pixels,painted.pixels);assert.equal(warped.history,painted.history+1);
  await key('d');assert.equal((await inspect()).editing,'transform');
  await key('Shift+ArrowRight');await key('Shift+ArrowDown');await click('previewApply');
  const transformed=await inspect();assert.equal(transformed.box[0],warped.box[0]+10);assert.equal(transformed.box[1],warped.box[1]+10);
  assert.equal(transformed.shape,warped.shape);assert.notEqual(transformed.pixels,warped.pixels);
  await key('f');await click('filter-invert');await slide(p,'fx-mix',53);await ready();
  const preview=await inspect();assert.equal(preview.pixels,transformed.pixels);assert.notEqual(preview.art,transformed.art);
  await click('previewApply');const filtered=await inspect();assert.equal(filtered.art,preview.art);
  assert.notEqual(filtered.pixels,transformed.pixels);assert.equal(filtered.layers,2);assert.equal(filtered.shape,warped.shape);
  await key('Control+z');assert.equal((await inspect()).pixels,transformed.pixels);
  await key('Control+z');const movedBack=await inspect();assert.equal(movedBack.pixels,warped.pixels);assert.deepEqual(movedBack.box,warped.box);
  await key('Control+z');assert.equal((await inspect()).pixels,painted.pixels);
  await key('Control+z');assert.equal((await inspect()).pixels,punched.pixels);
  for(const s of [painted,warped,transformed,filtered]){await key('Control+y');assert.equal((await inspect()).pixels,s.pixels)}
  await key('Control+d');const finished=await inspect();assert.equal(finished.area,0);assert(finished.frames>initial.frames);
  const output=await save(p,()=>key('Control+s'),'walkthrough.sora');
  assert(output.endsWith('.sora'));assert(fs.statSync(file('walkthrough.sora')).size>3000);
  const final=await p.evaluate(()=>{
    const reader=P.film.reader(),last=reader.seek(P.film.frames.length-1);
    return {frames:P.film.frames.length,crc:IPV.crc(last.data),art:IPV.crc(context(surface).getImageData(0,0,P.width,P.height).data)}
  });
  console.log('All five tools',finished.layers,'layers',finished.history,'undo entries',final.frames,'replay frames',output);
});
