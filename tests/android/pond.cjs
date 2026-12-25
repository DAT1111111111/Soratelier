const {run,click,label,shot,sig,assert,out,fs}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id),activated=()=>p.waitForFunction(()=>!!P&&!busy&&P.motion&&Frames.entries().length===30&&zoom<1);
 const download=async(file,button)=>{
  const event=p.waitForEvent('download',{timeout:105000});await tap(button);const dl=await event;
  await dl.saveAs(out(file));console.log('export',file,fs.statSync(out(file)).size);
  await p.waitForFunction(()=>!busy)
 };
 await shot(p,'25-home');await tap('samplePond');await activated();
 const initial=await sig(p);assert.equal(initial.layers.length,32);await shot(p,'25-pond');
 const colors=await p.evaluate(()=>{
  const v=Frames.track(P,800),read=v.reader();
  const hashes=v.frames.map((f,i)=>IPV.crc(read.seek(i).data));v.dispose();return hashes
 });
 assert.equal(new Set(colors).size,30);assert.equal(initial.art,colors[0]);
 await tap('cell-1');assert.equal((await sig(p)).art,colors[1]);
 await tap('cell-0');await tap('playTimeline');
 await p.waitForFunction(()=>+$('celSeek').value>0);
 await tap('celPlay');await shot(p,'25-pond-play');
 await tap('celExport');await tap('celAbort');await p.waitForFunction(()=>!busy);
 assert.match(await p.innerText('.celNote'),/canceled/);
 await download('lily-pond.gif','celExport');await p.selectOption('#celFormat','webm');
 await download('lily-pond.webm','celExport');await tap('closeReplay');
 assert.equal((await sig(p)).art,initial.art);
 await download('lily-pond.sora','save');await tap('galleryBack');await p.waitForSelector('.projectItem');
 await tap('.projectMore');await label(p,'Pin to top');await p.waitForSelector('.galleryPin');
 await p.reload();await p.waitForSelector('.galleryPin');await tap('.projectItem .coverCard');await activated();
 const loaded=await sig(p);assert.deepEqual(loaded.layers,initial.layers);assert.equal(loaded.art,initial.art);
 await tap('cell-1');assert.equal((await sig(p)).art,colors[1]);
 await tap('galleryBack');await p.waitForSelector('.galleryPin');
 for(let i=0;i<2;i++){
  await tap('newPainting');await p.fill('#newName',i?'Kite':'Cherry');await p.fill('#newW','390');await p.fill('#newH','270');await tap('accept');
  await p.waitForFunction(()=>!!P&&!busy&&!Frames.has());
  await tap('galleryBack');await p.waitForFunction(n=>document.querySelectorAll('.projectItem').length===n,i+2)
 }
 const names=()=>p.locator('.projectItem .caption strong').allTextContents();
 assert.deepEqual(await names(),['Lily Pond','Kite','Cherry']);await p.selectOption('#sortArt','name');assert.deepEqual(await names(),['Lily Pond','Cherry','Kite']);
 await p.fill('#searchArt','kI');assert.deepEqual(await names(),['Kite']);await p.fill('#searchArt','');await p.selectOption('#sortArt','motion');assert.deepEqual(await names(),['Lily Pond']);
 await p.selectOption('#sortArt','recent');await shot(p,'25-sorted');console.log('gallery and playback checked',initial.art);
});
