const {run,out,click,label,drag,shot,sig,assert,fs}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id),snap=()=>p.evaluate(()=>[P.layers.map(l=>[l.hold,l.visible]),P.active,Frames.order().times,P.motion]);
 const frame=async id=>{await tap(id);await p.waitForTimeout(110)};
 const range=(id,n)=>p.evaluate(([id,n])=>{const input=$(id);input.value=n;input.dispatchEvent(new Event('input'));input.dispatchEvent(new Event('change'))},[id,n]);
 const saved=async(type,name)=>{
  if(type)await p.selectOption('#celFormat',type);
  const dl=p.waitForEvent('download',{timeout:45000});await tap('celExport');const file=await dl;
  await file.saveAs(out(name));assert(fs.statSync(out(name)).size>200);
  await p.waitForFunction(()=>!busy);
 };
 await tap('newPainting');await p.fill('#newName','Tide');await p.fill('#newW','480');await p.fill('#newH','360');
 await p.check('#asAnimation');await tap('accept');await p.waitForFunction(()=>P&&Frames.has()&&zoom<1);
 await shot(p,'25-blank');await drag(p,[[.2,.28],[.7,.64]]);
 const a=await sig(p);assert(a.undo>0);
 await frame('celAdd');const b=await sig(p);assert.notEqual(a.art,b.art);
 assert(await p.evaluate(()=>!$('onion').hidden&&Frames.entries().length===2));
 await tap('celTint');assert.equal((await sig(p)).art,b.art);assert(await p.evaluate(()=>$('onion').hidden));
 await tap('celTint');await drag(p,[[.75,.29],[.25,.6]]);const c=await sig(p);assert.notEqual(c.art,b.art);
 await frame('cell-0');assert.equal((await sig(p)).art,a.art);
 await tap('undo');assert.equal((await sig(p)).art,b.art);
 await tap('redo');assert.equal((await sig(p)).art,c.art);
 await tap('celOptions');await range('celHold',2);await range('celFPS',8);await p.selectOption('#celMode','bounce');await shot(p,'25-options');
 await frame('celCopy');assert.equal((await sig(p)).art,c.art);assert.equal((await snap())[0].length,3);
 await drag(p,[[.14,.5],[.68,.74]]);const d=await sig(p);assert.notEqual(c.art,d.art);
 await tap('celOptions');await frame('celEarlier');assert.equal((await snap())[1],1);
 await tap('celOptions');await frame('celDelete');assert.equal((await snap())[0].length,2);
 await tap('undo');const before=await snap();console.log('timeline',before);assert.deepEqual(before[2],[0,125,375,625,875]);
 await frame('cell-2');await frame('cell-1');assert.equal((await sig(p)).art,d.art);await shot(p,'25-edit');
 await tap('galleryBack');await p.waitForSelector('.projectItem');await p.reload();await tap('.projectItem .coverCard');await p.waitForFunction(()=>P&&Frames.has()&&zoom<1);
 assert.deepEqual(await snap(),before);assert.equal((await sig(p)).art,d.art);
 await tap('playTimeline');await p.waitForSelector('#replay[open]');await shot(p,'25-player');
 await tap('celPlay');await range('celSeek',1);
 await saved('gif','tide.gif');await saved('webm','tide.webm');await saved('sheet','tide-sheet.png');await saved('png','tide.png');
 await tap('closeReplay');assert.equal((await sig(p)).art,d.art);assert.deepEqual(await snap(),before);
 await tap('celOptions');await tap('celCollapse');assert(await p.isHidden('#onion'));await tap('showTimeline');
 await p.evaluate(()=>groupActive());assert(await p.evaluate(()=>A().folder&&A().hold===2&&Frames.entries().length===3));
 await frame('cell-0');await frame('cell-1');assert.equal((await sig(p)).art,d.art);
 const roundTrip=await p.evaluate(async()=>{
  const v=await StudioFiles.decode(await StudioFiles.encode(P));
  const data=Frames.pack(v);return [v.layers.length,JSON.stringify(data)===JSON.stringify(Frames.pack(P)),v.layers[2].folder]
 });
 assert.deepEqual(roundTrip,[4,true,true]);await frame('celAdd');
 assert(await p.evaluate(()=>A().hold&&!A().depth&&!A().folder));
 await tap('celOptions');await tap('celDetach');assert(await p.evaluate(()=>!A().hold&&Frames.entries().length===3));
 await tap('galleryBack');await p.waitForSelector('.projectItem');await tap('newPainting');await tap('accept');await p.waitForFunction(()=>!!P&&!Frames.has());
 await tap('dockCreate');await label(p,'Frame animation');await tap('animateCurrent');await p.waitForSelector('#timeline');
 assert(await p.evaluate(()=>Frames.has()&&Frames.entries().length===1));
});
