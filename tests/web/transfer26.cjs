'use strict';
const {launch,assert,fs,path,url}=require('./kit.cjs');
const output=path.resolve(__dirname,'../test-output');
fs.mkdirSync(output,{recursive:true});
const out=(name)=>path.join(output,name);
const mobile=process.env.SORA_ANDROID_HTML||path.resolve(__dirname,'../android/build/index.html');
const desktop=process.env.SORA_HTML||path.resolve(__dirname,'../Soratelier.html');
const errors=[];
async function open(b,android){
 const id=android?'android':'desktop';
 const p=await b.newPage({viewport:android?{width:393,height:827}:{width:1350,height:900},hasTouch:true,isMobile:android,deviceScaleFactor:1,acceptDownloads:true});
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(id,e.stack)});
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,128));errors.push(m.text().slice(0,128))}});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network request')});
 await p.goto(url(android?mobile:desktop));await p.waitForFunction(()=>$('loading').hidden);
 return p
}
async function visuals(p,android){
 const id=android?'android':'desktop',ev=s=>p.evaluate(s);
 const snap=n=>p.screenshot({path:out(id+'-'+n+'.png')});
 if(!await ev('Gallery.visible()'))await ev('Gallery.home()');
 await p.waitForSelector('#sampleLantern');await p.locator('#sampleLantern').scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>$('sampleLantern').querySelector('img').naturalWidth>0);await snap('home26');
 await p.click('#sampleLantern');await p.waitForFunction(()=>!!P&&P.name==='Lantern Ferry'&&!Gallery.visible());
 await p.waitForTimeout(150);await snap('ferry26');
 await ev('ColorStudio.effects()');await p.waitForTimeout(120);await snap('light26');
 await p.click('#cancel');await ev('StudioKit.open()');await p.click('#kitFerry');
 assert.equal(await ev('dialog.querySelector(".kitHeader").innerText.includes("17 new items")'),true);
 await snap('kit26');await p.click('#accept');
 assert.deepEqual(await ev('(()=>{const s=StudioKit.pack();return [s.brushes.length,s.palettes.length,s.gradients.length,s.favorites.length,StudioKit.merge(s).total]})()'),[6,2,3,6,0]);
 const [save]=await Promise.all([p.waitForEvent('download'),ev('StudioKit.open();$("accept").click()')]);
 await save.saveAs(out(id+'-Ferry.sorakit'));
 await ev('setTool("brush")');await p.click('#presetName');await p.getByRole('button',{name:'Saved',exact:true}).last().click();
 await p.waitForTimeout(120);await snap('brushes26');await p.click('#custom-ferry-fireflies');
 assert.equal(await ev('customId'),'ferry-fireflies');
 await ev('setColor("#ffce54")');
 const rect=await p.locator('#surface').boundingBox();
 await p.mouse.move(rect.x+rect.width*.24,rect.y+rect.height*.46);await p.mouse.down();
 await p.mouse.move(rect.x+rect.width*.53,rect.y+rect.height*.19,{steps:7});await p.mouse.up();
 await p.waitForTimeout(100);assert.equal(await ev('undoList.length'),1);
 assert.equal(await ev('surface.toDataURL()===compositeProject(P).toDataURL()'),true);
 await ev('travel(true)');await p.waitForTimeout(100);
 assert.equal(await ev('surface.toDataURL()===compositeProject(P).toDataURL()'),true);
 await ev('ColorStudio.effects()');await p.selectOption('#fxStyle','Film');
 await p.locator('#curveGraph').click({position:{x:95,y:62}});await p.click('#accept');
 assert.equal(await ev('A().fx.curve.on&&A().fx.curve.points[0].length===5'),true);
 console.log(id,'study, application, sample kit, brush stamping, history')
}
async function logic(p,id){
 const check=async(name,fn)=>{const report=await p.evaluate(fn);console.log(id,name,JSON.stringify(report));assert.equal(report.ok,true,name+' '+JSON.stringify(report))};
 await check('library merge, collision, invalid data, rollback',()=>{
  const source=StudioKit.starter(),c=source.brushes[0];c.settings.size++;
  const original=JSON.stringify(StudioKit.pack()),before=localStorage.getItem(savedBrushKey);
  const p=StudioKit.merge(source),merged=p.b.at(-1);
  const set=Storage.prototype.setItem;let rolled=false;
  try{
   Storage.prototype.setItem=function(k,v){if(k===Pigment.storeKey)throw Error('quota');return set.call(this,k,v)};
   StudioKit.commit(p)
  }catch{rolled=localStorage.getItem(savedBrushKey)===before&&JSON.stringify(StudioKit.pack())===original}
  finally{Storage.prototype.setItem=set}
  const valid=StudioKit.commit(p);
  const unique=merged.name==='Firefly trail (2)'&&merged.id!==c.id&&p.p.favorites.includes('user-'+merged.id)&&!StudioKit.merge(source).total;
  let rejected=0;
  for(const damage of [s=>s.brushes[0].settings.stamp='bad',s=>s.palettes[0].colors[0]='#fghill',s=>s.gradients[0].stops[0][0]=3,s=>s.brushes[0].settings.size=-5,s=>s.brushes.push(s.brushes[0])]){
    const src=structuredClone(source);damage(src);try{StudioKit.read(src)}catch{rejected++}
  }
  return {ok:valid&&unique&&rolled&&rejected===5,rolled,unique,rejected}
 });
 await check('fill operations',()=>{
   const w=76,h=50,c=canvas(w,h),g=context(c),pixel=(x,y)=>[...g.getImageData(x,y,1,1).data];
   const build=n=>{g.clearRect(0,0,w,h);g.fillStyle='#191b21';g.fillRect(32,0,3,50);g.clearRect(32,19,3,n)};
   const apply=(cfg,extra={})=>PaintOps.flood(g,10,10,{color:'#ff3000',opacity:1,tolerance:0,smart:{gap:0,grow:0,global:false,erase:false,...cfg},...extra});
   let good=0;
   for(let i=1;i<=12;i++){
     build(i);apply({gap:i});if(pixel(45,25)[3]===0&&pixel(31,29)[0]===255&&pixel(30,42)[3]===255&&pixel(10,10)[0]===255)good++;
     build(i+1);apply({gap:i});if(pixel(45,25)[3]===255)good++
   }
   build(0);apply({grow:2});const expanded=pixel(33,8)[0]===255&&pixel(34,8)[0]===25;
   build(0);apply({global:true});const disjoint=pixel(45,25)[3]===255&&pixel(32,33)[0]===25;
   apply({global:true},{erase:true,opacity:.5});const erased=pixel(45,25)[3]===128;
   build(2);const ref=copyCanvas(c);g.clearRect(0,0,w,h);
   const mask=new Uint8Array(w*h);mask.fill(255);mask[8*w+7]=0;
   apply({gap:2,grow:1},{reference:ref,selection:{x:0,y:0,w,h,mask}});
   const covered=pixel(7,8)[3]===0&&pixel(32,33)[3]===255&&pixel(45,25)[3]===0;
   build(0);apply({global:true},{alphaLock:true});const locked=pixel(45,25)[3]===0;
   return {ok:good===24&&expanded&&disjoint&&erased&&covered&&locked,good,expanded,disjoint,erased,covered,locked}
 });
 await check('gradient geometry',()=>{
   const s=[[0,'#ff0000',100],[50,'#00ff00',80],[100,'#0000ff',100]],c=canvas(244,126),g=context(c);
   const pixel=(x,y)=>[...g.getImageData(x,y,1,1).data];
   const pass=[];
   for(const type of Gradients.types){
     g.clearRect(0,0,244,126);
     PaintOps.draw(g,{x:121.5,y:61.5},{x:221.5,y:61.5},{tool:'gradient',ramp:{type,stops:s},opacity:1});
     const center=pixel(121,61),left=pixel(21,61),right=pixel(221,61),mid=pixel(171,61),north=pixel(121,11);
     if(type==='sweep'){pass.push(left[1]>248&&right[0]>248&&north[2]>110);continue}
     pass.push(center[0]>250&&right[2]>250&&mid[1]>250&&mid[3]===204&&(type==='radial'?north[1]>250:north[0]>250)&&(type==='linear'?left[0]:left[2])>250)
   }
   return {ok:pass.every(Boolean),pass}
 });
 await check('tiled effects, partial redraw, raw pixels and history',()=>{
   const w=834,h=635,l=layer('Tile test',canvas(w,h)),g=context(l.canvas);
   g.fillStyle='#fc7046';g.fillRect(561,553,35,57);g.fillStyle='#304cb3';g.fillRect(114,144,250,115);
   const fx=LayerFX.style('Sticker');for(const key of LayerFX.keys)fx[key].on=true;
   fx.shadow.x=-13;fx.shadow.y=21;fx.shadow.radius=25;fx.glow.radius=9;
   fx.curve.points[2]=[[0,5],[125,216],[255,254]];l.fx=fx;
   useProject({name:'Boundaries',width:w,height:h,active:0,layers:[l],background:null},true);
   const snap=c=>c.toDataURL(),raw=snap(l.canvas),first=snap(surface);
   const old=copyCanvas(l.canvas);
   g.fillStyle='#f9bc12';g.fillRect(552,550,45,91);
   rememberPixels(old,{x:552,y:550,w:45,h:85});
   flushPaint();const local=snap(surface);LayerFX.clear();render();const all=snap(surface);
   travel(true);const undo=snap(surface)===first&&snap(A().canvas)===raw;travel(false);const redo=snap(surface)===all;
   const direct=LayerFX.render(A().canvas,A().fx,canvas(w,h)),rect={x:490,y:490,w:260,h:145};
   const sub=LayerFX.render(A().canvas,A().fx,canvas(w,h),rect);
   const area=c=>context(c).getImageData(rect.x,rect.y,rect.w,rect.h).data;
   const a=area(direct),b=area(sub);
   const seams=a.reduce((v,k,i)=>v+(k!==b[i]),0);
   return {ok:undo&&redo&&local===all&&first!==all&&!seams,undo,redo,seams,partial:local===all}
 });
 await check('PNG appearance in native, PSD and OpenRaster files',async()=>{
   const w=130,h=103,c=canvas(w,h),l=layer('Test',c),g=context(c);
   g.fillStyle='#6282b4';g.fillRect(30,24,49,35);l.fx=LayerFX.style('Sticker');l.fx.shadow.on=false;
   const doc={width:w,height:h,name:'Sticker',active:0,layers:[l],background:null};
   const raw=c.toDataURL(),composite=compositeProject(doc).toDataURL();
   const native=await StudioFiles.decode(await StudioFiles.encode(doc)),psd=await Photoshop.read(new File([await Photoshop.write(doc)],'Sticker.psd')),ora=await StudioFiles.importORA(new File([await StudioFiles.exportORA(doc)],'Sticker.ora'));
   const images=[native,psd,ora].map(d=>compositeProject(d).toDataURL()===composite);
   const safe=c.toDataURL()===raw&&native.layers[0].canvas.toDataURL()===raw&&LayerFX.active(native.layers[0]);
   return {ok:images.every(Boolean)&&safe,images,safe}
 });
 await check('mask, clipping, editor and frame boundaries',async()=>{
   const w=162,h=121,l=layer('Lights',canvas(w,h)),m=layer('Clip',canvas(w,h)),g=context(l.canvas);
   g.fillStyle='#300000';g.fillRect(25,17,80,80);l.fx=LayerFX.style('Sticker');
   l.mask=canvas(w,h);const mg=context(l.mask);mg.fillStyle='white';mg.fillRect(0,0,66,121);
   mg.fillStyle='black';mg.fillRect(66,0,96,121);
   m.clip=true;const cg=context(m.canvas);cg.fillStyle='blue';cg.fillRect(0,0,w,h);
   const d={width:w,height:h,name:'Lamp',active:0,background:null,layers:[l,m]};
   useProject(d,true);
   const rgba=(c,x,y)=>[...context(c).getImageData(x,y,1,1).data];
   const show=rgba(surface,23,34)[2]===255&&rgba(surface,90,34)[3]===0;
   const before=surface.toDataURL(),trim=Reframe.trim();
   LayerMasks.remove(true);
   const baked=!A().mask&&!A().fx&&surface.toDataURL()===before;
   travel(true);ColorStudio.bake();const flatten=!!A().mask&&!A().fx&&surface.toDataURL()===before;travel(true);
   Reframe.apply({x:-13,y:-7,w:w+25,h:h+18});
   const inset=rgba(A().mask,77,42)[0]===255&&rgba(A().mask,79,42)[0]===0&&rgba(A().mask,1,1)[0]===255&&rgba(A().canvas,38,24)[0]===48;
   travel(true);const undo=surface.toDataURL()===before;travel(false);
   const loaded=await StudioFiles.decode(await StudioFiles.encode(P));
   const match=compositeProject(loaded).toDataURL()===surface.toDataURL();
   return {ok:show&&trim.w<67&&inset&&undo&&match&&baked&&flatten,show,inset,trim,undo,match,baked,flatten}
 });
 await check('editable text, perspective and panel translation',async()=>{
   const d=airMail(),w=d.width,h=d.height,offset=29;
   d.ruler={mode:'vertical',cx:.29,cy:.64};useProject(d,true);
   const point=P.perspective.points[0].x*w,items=P.layers.filter(l=>l.drawing),kind=items.map(l=>l.drawing.kind);
   const coordinates=p=>p.layers.filter(l=>l.drawing).map(l=>{const o=l.drawing.items[0];return o.type==='panel'?o.points[0].x:o.matrix[4]});
   const old=coordinates(P);
   Reframe.apply({x:offset,y:-23,w:w-50,h:h+50});
   const moved=coordinates(P).every((x,i)=>Math.abs(x-old[i]+offset)<.01)&&Math.abs(P.perspective.points[0].x*P.width-point+offset)<.01;
   const ruler=Math.abs(P.ruler.cx*P.width-.29*w+offset)<.001;
   travel(true);const undo=P.ruler.cx===.29&&P.perspective.points[0].x*w===point&&P.width===w;travel(false);
   const n=await StudioFiles.decode(await StudioFiles.encode(P));
   const roundtrip=JSON.stringify(coordinates(P))===JSON.stringify(coordinates(n));
   return {ok:moved&&ruler&&undo&&roundtrip,moved,ruler,undo,roundtrip,kind}
 });
 await check('animation timing and effects',async()=>{
   const p=Pond.make();useProject(p,true);
   const model=JSON.stringify(Frames.pack(P)),a=P.layers.find(l=>l.hold);
   a.fx=LayerFX.style('Film');
   Reframe.apply({x:-12,y:15,w:843,h:563});
   const same=JSON.stringify(Frames.pack(P))===model;
   const d=await StudioFiles.decode(await StudioFiles.encode(P)),f=d.layers.find(l=>l.hold);
   travel(true);const undo=P.width===800&&P.height===600&&JSON.stringify(Frames.pack(P))===model;
   return {ok:!!(same&&undo&&LayerFX.active(f)&&JSON.stringify(Frames.pack(d))===model),undo,same,frames:d.layers.filter(l=>l.hold).length}
 })
}
const checksum=async p=>await p.evaluate(()=>{
 const digest=c=>{const d=context(c).getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i++)h=Math.imul(h^d[i],16777619);return h>>>0};
 return {width:P.width,height:P.height,hash:digest(surface),fx:P.layers.map(l=>l.fx||null),active:P.active,names:P.layers.map(l=>l.name),pixels:P.layers.map(l=>digest(l.canvas))}
});
async function send(p,q,name){
 const want=await checksum(p);
 const [f]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.evaluate(async()=>{
   const data=await StudioFiles.encode(P);const a=document.createElement('a');
   a.href=URL.createObjectURL(data);a.download='Ferry.sora';a.click()
 })]);
 const dest=out(name+'.sora');await f.saveAs(dest);
 await q.evaluate(()=>{const x=document.createElement('input');x.type='file';x.id='releaseSample';x.hidden=true;document.body.append(x)});
 await q.setInputFiles('#releaseSample',dest);
 await q.evaluate(async()=>{const file=$('releaseSample');let d=await StudioFiles.decode(file.files[0]);file.remove();useProject(d,true)});
 const got=await checksum(q);
 assert.deepEqual(got,want);console.log('PASS',name,fs.statSync(dest).size,'bytes  · ',got.names.length,'layers, all pixels and live styles match');
}
(async()=>{
 const b=await launch();
 try{
   const a=await open(b,false),m=await open(b,true);
   try{
     await visuals(a,false);await visuals(m,true);
     for(const [p,id] of [[m,'desktop'],[a,'android']]){
       await p.evaluate(()=>{customBrushes=[];Pigment.adopt({sets:[],favorites:[]});Gradients.replace([]);StudioKit.open()});
       await p.setInputFiles('#kitFile',out(id+'-Ferry.sorakit'));
       await p.waitForSelector('#accept[aria-label="Add to library"]');await p.click('#accept');
       const imported=await p.evaluate(()=>StudioKit.pack());
       assert.deepEqual(imported,JSON.parse(fs.readFileSync(out(id+'-Ferry.sorakit'),'utf8')));
       console.log('PASS exchanged kit',id)
     }
     await send(a,m,'Windows Ferry');
     await m.evaluate(()=>{ColorStudio.copy();chooseLayer(7);ColorStudio.paste();Reframe.apply({x:-21,y:-14,w:1482,h:988})});
     await send(m,a,'Android Ferry');
     await logic(a,'desktop');await logic(m,'android');
     assert.deepEqual(errors,[]);console.log('PASS finishing and transfer suite')
   }catch(e){
     for(const [i,p] of [a,m].entries())await p.screenshot({path:out('issues26-'+i+'.png')}).catch(()=>{});
     throw e
   }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1350));process.exitCode=1});
