'use strict';
const {run,assert,stroke,snap,file}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(18000);
 const ev=(fn,arg)=>p.evaluate(fn,arg),click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k);
 const status=()=>ev(()=>({
   layer:IPV.crc(context(A().canvas).getImageData(0,0,P.width,P.height).data),
   image:IPV.crc(context(surface).getImageData(0,0,P.width,P.height).data),
   box:sel?[sel.x,sel.y,sel.w,sel.h,sel.mask?IPV.crc(sel.mask):null]:null,
   preview:Workshop.current?.kind||null,frames:P.film.frames.length,undos:undoList.length,count:P.layers.length,rev:revision
 }));
 const num=async(id,v)=>{const f=p.locator('#pose'+id);await f.fill(String(v));await f.press('Tab')};
 const current=async k=>Number(await p.inputValue('#pose'+k));
 const drag=async(grip,dx,dy,shift=false)=>{
   const b=await p.locator('#poseGuides [data-grip="'+grip+'"]').boundingBox();assert(b,grip);
   const x=b.x+b.width/2,y=b.y+b.height/2;
   if(shift)await p.keyboard.down('Shift');
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:10});await p.mouse.up();
   if(shift)await p.keyboard.up('Shift')
 };
 const defaults=await status();await click('tool-transform');assert.equal(await p.inputValue('#editSource'),'visible');
 await drag('corner2',-115,-54);const s1=await status();
 assert(s1.image!==defaults.image&&s1.layer===defaults.layer&&s1.undos===0&&s1.rev===defaults.rev);
 await key('Escape');assert.deepEqual(await status(),defaults);
 await ev(()=>{
   const w=341,h=259,c=canvas(w,h),g=context(c),sky=layer('Sky',canvas(w,h));
   g.fillStyle='#195ffc';g.fillRect(43,33,79,61);g.fillStyle='#ee6822';g.fillRect(43,33,11,16);
   context(sky.canvas).fillStyle='#e3ccf1';context(sky.canvas).fillRect(0,0,w,h);
   useProject({width:w,height:h,layers:[sky,layer('Example',c)],active:1,background:'#ffffff',name:'Transform study'},false);
   clearTimeout(saveTimer)
 });
 const initial=await status();
 await key('d');assert.equal((await status()).preview,'transform');
 assert.equal(await current('Width'),79);assert.equal(await current('Height'),61);
 await num('Width',158);assert.equal(await current('Height'),122);
 await num('X',143);await num('Y',116);await num('Angle',30);
 assert(Math.abs((await current('Angle'))-30)<.1);await click('flipH');await click('turnRight');await click('flipV');
 assert.notEqual((await status()).image,initial.image);await click('previewReset');assert.equal((await status()).image,initial.image);
 await click('poseX');await key('Tab');await p.locator('#benchClose').focus();await key('ArrowRight');assert.equal(await current('X'),83.5);
 await click('previewCancel');assert.deepEqual(await status(),initial);
 await key('Control+t');assert.equal((await status()).preview,'transform');await p.locator('#interpolation').selectOption('pixel');
 await num('X',162.5);await num('Y',111.5);const moved=await status();
 assert.equal(moved.layer,initial.layer);assert.notEqual(moved.image,initial.image);
 const frozen=await ev(async()=>{
   const a=await StudioFiles.decode(await StudioFiles.encode(P,true));return IPV.crc(context(a.layers[1].canvas).getImageData(0,0,a.width,a.height).data)
 });assert.equal(frozen,initial.layer);
 await click('previewApply');const committed=await status();
 assert.equal(committed.image,moved.image);assert.notEqual(committed.layer,initial.layer);assert.equal(committed.frames,initial.frames+1);
 assert.deepEqual(await ev(()=>[...context(A().canvas).getImageData(123,81,1,1).data]),[238,104,34,255]);
 assert.equal(await ev(()=>context(A().canvas).getImageData(43,33,1,1).data[3]),0);
 await key('Control+z');assert.equal((await status()).layer,initial.layer);
 await key('Control+y');assert.equal((await status()).image,committed.image);await key('Control+z');
 await ev(()=>selectRect(Marquee.polygon([{x:41,y:30},{x:123,y:31},{x:44,y:91}])));
 const base=await status();
 await click('tool-transform');await drag('move',85,52);
 const scaled=await status();assert.notEqual(scaled.image,base.image);
 const orig=await p.locator('#previewBefore').boundingBox();
 await p.mouse.move(orig.x+20,orig.y+12);await p.mouse.down();assert.equal((await status()).image,base.image);await p.mouse.up();
 assert.equal((await status()).image,scaled.image);
 await click('distortMode');
 const old=await current('Width');await drag('corner1',31,-23);assert.notEqual(await current('Width'),old);
 await drag('edge2',0,19);await drag('rotate',51,35,true);await snap(p,'distorted');
 const preview=await status();assert.notEqual(preview.image,scaled.image);
 await click('previewApply');const after=await status();assert.equal(after.image,preview.image);
 assert.notDeepEqual(after.box,base.box);assert(after.box[4]);assert.equal(after.undos,base.undos+1);
 await key('Control+z');const undo=await status();assert.equal(undo.image,base.image);assert.deepEqual(undo.box,base.box);
 await key('Control+Shift+z');const redo=await status();assert.equal(redo.image,after.image);assert.deepEqual(redo.box,after.box);
 await ev(()=>{P.active=1;selectRect(null);A().alphaLock=true;setTool('transform')});assert(!(await status()).preview);
 await ev(()=>{A().alphaLock=false;A().locked=true;setTool('transform')});assert(!(await status()).preview);
 const results=await ev(()=>{
   A().locked=false;clearTimeout(saveTimer);
   const list=[[{x:8,y:7},{x:66,y:9},{x:70,y:51},{x:4,y:67}],[{x:40,y:0},{x:10,y:5},{x:19,y:44},{x:50,y:42}]];
   let max=0;
   for(const q of list){
     if(!FreeTransform.valid(q))throw Error('valid quad');
     const [a,b,c,d,e,f,g,h,i]=FreeTransform.inverse(q);
     const expect=[[0,0],[1,0],[1,1],[0,1]];
     q.forEach(({x,y},j)=>{
       const z=g*x+h*y+i,u=(a*x+b*y+c)/z,v=(d*x+e*y+f)/z;
       max=Math.max(max,Math.abs(u-expect[j][0]),Math.abs(v-expect[j][1]))
     });
   }
   const frame=P.film.drawImage(surface);
   return {max,film:P.film.prev.every((val,i)=>val===frame[i])}
 });
 assert(results.max<1e-8&&results.film);console.log('Free transform, compare, move, numeric controls, distortion, mask undo, locks, replay',results)
});
