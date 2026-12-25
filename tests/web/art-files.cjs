const {run,snap,stroke,blank,model,obj,scene,point,pixel,near,bar,grip,assert,slide,save,go,file,fs}=require('./art-kit.cjs');
run(async (p,b)=>{
 const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),ev=f=>p.evaluate(f);
 await blank(p,600,450);await key('n');await click('art-rect');await stroke(p,[[.15,.18],[.81,.78]]);
 await click('art-select');await click('vStyle');await slide(p,'vFill','#e1d6ff');await click('closeArtStyle');
 await click('newMask');await click('maskBlack');await key('b');await slide(p,'brushSize',60);
 await stroke(p,[[.28,.2],[.28,.8]],12);assert.equal(await ev(()=>LayerStack.isMask()),true);await click('maskDone');
 await key('Control+g');await key('t');await click('addBalloon');await p.fill('#words','Đường chân trời\nHorizon 01');await click('accept');
 await key('c');await click('addPanels');await click('layout-slash');await click('accept');
 await key('o');await click('vpMode3');await click('vpAxis1');await click('vpClose');
 await ev(()=>{clearTimeout(saveTimer);window.sig=(p=P)=>{const c=compositeProject(p),crc=c=>c&&IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
  return {a:p.active,w:p.width,h:p.height,art:crc(c),settings:p.perspective,layers:p.layers.map(l=>[l.name,l.depth||0,!!l.folder,l.drawing,crc(l.canvas),crc(l.mask)])}}});
 const original=await ev(()=>sig());
 assert.deepEqual(original.layers.map(l=>l[3]?.kind).filter(Boolean),['vector','text','panels']);
 assert.ok(original.layers.some(l=>l[2]));await save(p,()=>key('Control+s'),'edition.sora');
 await save(p,()=>ev(()=>saveFile('psd')),'edition.psd');await save(p,()=>ev(()=>saveFile('png')),'edition.png');
 const res=await ev(async()=>{
  clearTimeout(saveTimer);await StudioFiles.saveLocal(P,true);
  const loaded=await StudioFiles.loadLocal();const b=await StudioFiles.encode(P,true),data=await StudioFiles.decode(b);
  const ora=await StudioFiles.importORA(new File([await StudioFiles.exportORA(P,true)],'page.ora'));
  const psd=await Photoshop.read(new File([await Photoshop.write(P)],'page.psd'));
  const compare=t=>{const img=pr=>context(compositeProject(pr)).getImageData(0,0,pr.width,pr.height).data,a=img(P),b=img(t);let n=0,m=0;for(let j=0;j<a.length;j++){const d=Math.abs(a[j]-b[j]);n+=Number(d>0);if(d>m)m=d}return {channels:n,max:m}};
  return {oraDiff:compare(ora),psdDiff:compare(psd),auto:sig(loaded),data:sig(data),ora:sig(ora).art,psd:sig(psd).art,
   raster:psd.layers.every(l=>!l.drawing)&&ora.layers.every(l=>!l.drawing),masks:psd.layers.filter(l=>l.mask).length,
   len:psd.layers.length,frames:data.film?.frames.length}
 });console.log('Pixel differences per channel',res.oraDiff,res.psdDiff);assert.deepEqual(res.auto,original);assert.deepEqual(res.data,original);assert.equal(res.psd,original.art);// ORA composites the folder onto transparent pixels before the paper. Allow one rounding unit.
 assert.ok(res.oraDiff.max<=1&&res.oraDiff.channels<50);
 assert.equal(res.raster,true);assert.equal(res.masks,1);assert.equal(res.len,original.layers.length);assert.ok(res.frames>=4);
 console.log('Native + autosave preserved visibility, objects, masks, folders, perspective and rendered pixels. PSD is identical. ORA within one rounding unit.',res.frames,'frames');
 const signatures=await ev(async()=>{
  const current=sig();chooseLayer(P.layers.findIndex(l=>l.drawing?.kind==='text'));ArtTools.edit();
  const t=sig(),first=StudioFiles.encode(P,true);ArtTools.replace({...ArtTools.item(),text:'A newer edit'});
  const second=StudioFiles.encode(P,true),now=sig();
  const [left,right]=await Promise.all([first,second].map(async job=>sig(await StudioFiles.decode(await job))));
  return {t,left,now,right}
 });assert.deepEqual(signatures.left,signatures.t);assert.deepEqual(signatures.right,signatures.now);assert.notEqual(signatures.left.art,signatures.right.art);
 await key('Control+z');await ev(()=>showNew(true));await p.fill('#newW','1200');await p.fill('#newH','900');await click('accept');
 const bigger=await ev(()=>sig());assert.equal(bigger.w,1200);const first=original.layers.find(l=>l[3]?.kind==='vector')[3].items[0],after=bigger.layers.find(l=>l[3]?.kind==='vector')[3].items[0];
 assert.deepEqual(after.nodes,first.nodes);near(after.matrix[0],2*first.matrix[0],1e-6);assert.deepEqual(original.settings,bigger.settings);
 await key('Control+z');assert.equal((await ev(()=>sig())).art,original.art);await key('Control+Shift+z');assert.equal((await ev(()=>sig())).art,bigger.art);
 console.log('Concurrent save snapshots are consistent. Nonuniform edit history, resize, undo, redo passed.');
 const q=await b.newPage({viewport:{width:1366,height:768}});q.setDefaultTimeout(8000);
 try{
  await go(q);await q.evaluate(()=>{dirty=false});await q.locator('#openFile').setInputFiles(file('edition.sora'));
  await q.waitForFunction(()=>!busy&&P.name==='Page 01'&&P.perspective?.count===3&&P.layers.some(l=>l.drawing));
  for(const kind of ['vector','panels','text']){
   await q.evaluate(kind=>chooseLayer(P.layers.findIndex(l=>l.drawing?.kind===kind)),kind);await q.click('#editDrawing');
   if(kind==='text'){assert.equal(await q.inputValue('#words'),'Đường chân trời\nHorizon 01');await q.fill('#words','Still editable');await q.click('#accept');assert.equal((await obj(q)).text,'Still editable')}
   else{
    const d=await model(q);await q.keyboard.press('ArrowRight');assert.notDeepEqual(await model(q),d);
    await q.keyboard.press('Control+z');assert.deepEqual(await model(q),d)
   }
  }
 }finally{await q.close()}
 const info=await ev(async()=>{
   const parts=async blob=>{
    const a=new Uint8Array(await blob.arrayBuffer()),v=new DataView(a.buffer),parts=new Map();
    for(let j=0;v.getUint32(j,true)===0x04034b50;){
     const size=v.getUint32(j+18,true),n=v.getUint16(j+26,true),start=j+30+n+v.getUint16(j+28,true);
     parts.set(new TextDecoder().decode(a.slice(j+30,j+30+n)),a.slice(start,start+size));j=start+size
    }return parts
   };
   const version=async project=>JSON.parse(new TextDecoder().decode((await parts(await StudioFiles.encode(project))).get('manifest.json'))).version;
   const flat={name:'v1',width:100,height:100,active:0,background:null,layers:[layer('a',canvas(100,100))]};
   const one=await version(flat);flat.layers[0].mask=canvas(100,100);const two=await version(flat);
   const source=await StudioFiles.encode(P),base=await parts(source);
   const read=async changes=>{const parts=new Map(base);for(const [k,v] of changes)parts.set(k,typeof v==='string'?IPV.bytes(v):v);return StudioFiles.decode(zipFiles([...parts]))};
   const manifest=JSON.parse(new TextDecoder().decode(base.get('manifest.json'))),layerInfo=manifest.layers.find(l=>l.artPath),item=manifest.layers.indexOf(layerInfo),before=sig(P);
   const lost=await read([[layerInfo.artPath,'{"kind":"vector","items":[{}]}']]);
   const redraw=await read([[layerInfo.path,'bad']]);
   const both=await read([[layerInfo.artPath,'bad'],[manifest.timelapse.path,'bad'],['manifest.json',JSON.stringify({...manifest,perspective:{count:-2}})]]);
   let refused=false;try{await read([[layerInfo.path,'bad'],[layerInfo.artPath,'bad']])}catch{refused=true}
   return {versions:[one,two,manifest.version],recovered:lost.recovered&&redraw.recovered,restoredPaint:!lost.layers[item].drawing&&sig(lost).art===before.art,
     restoredArt:!!redraw.layers[item].drawing&&sig(redraw).art===before.art,notes:both.warnings.length,refused}
 });
 assert.deepEqual(info,{versions:[1,2,3],recovered:true,restoredPaint:true,restoredArt:true,notes:3,refused:true});
 console.log('New window re-edit, v1, v2 and v3 encoding, damaged object, preview, guide and replay recovery',info);
});
