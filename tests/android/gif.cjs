const {run,out,assert,fs,click,shot,sig}=require('./kit.cjs');
function fixture(){
 const arr=[...Buffer.from('GIF89a'),3,0,5,0,0xf1,0,0,0,0,0,242,14,90,8,188,83,232,200,12];
 function add(x,y,w,h,style,dispose,ids){
  const bytes=[];let n=0,b=0;
  function code(i){b|=i<<n;n+=3;if(n>=8){bytes.push(b&255);n-=8;b>>>=8}}
  for(const i of ids){code(4);code(i)}code(5);if(n)bytes.push(b);
  arr.push(33,249,4,4*dispose+1,10,0,0,0,44,x,0,y,0,w,0,h,0,style,2,bytes.length,...bytes,0)
 }
 add(0,0,3,5,64,1,[1,1,1,1,2,3,3,3,3,2,2,2,3,2,1]);
 add(1,1,2,3,0,3,[2,1,3,1,2,3]);
 add(0,0,1,4,0,2,[0,3,1,2]);add(2,2,1,2,0,1,[1,1]);arr.push(59);
 fs.writeFileSync(out('interlaced.gif'),Buffer.from(arr))
}
run(async p=>{
 fixture();
 const read=async name=>{
  await p.setInputFiles('#openFile',out(name));
  await p.waitForFunction(n=>P?.name===n&&!busy||dialog.open,name.split('.')[0]);
  const data=await p.evaluate(()=>{
   if(dialog.open)throw Error(dialog.innerText);
   const hashes=P.layers.map(l=>IPV.crc(context(l.canvas).getImageData(0,0,P.width,P.height).data));
   return {hashes,times:Frames.order().times,mode:P.motion.mode,fps:P.motion.fps,active:P.active}
  });assert.equal(data.active,0);console.log(name,data.fps,data.mode,data.hashes.length,data.times.at(-1));
  fs.writeFileSync(out(name+'.json'),JSON.stringify(data));return data
 };
 const fields=await read('interlaced.gif');assert.equal(fields.mode,'once');assert.deepEqual(fields.times,[0,100,200,300,400]);
 const opaque=await read('opaque.gif');assert.equal(opaque.hashes[1],opaque.hashes[2]);assert.deepEqual(opaque.times,[0,150,320,560,710,1030]);
 const transparent=await read('palette-check.gif');assert.equal(transparent.mode,'loop');assert.deepEqual(transparent.times,[0,90,180,370,460,760]);
 const lily=await read('lily-pond.gif');assert.equal(lily.fps,12);assert.equal(lily.hashes.length,30);assert.equal(lily.times.at(-1),2500);
 await shot(p,'25-reimport');
 const restored=await p.evaluate(async()=>Frames.order(await StudioFiles.decode(await StudioFiles.encode(P))).times);
 assert.deepEqual(restored,lily.times);
 await click(p,'celOptions');
 await p.evaluate(()=>{const s=$('celFPS');s.value=20;s.dispatchEvent(new Event('input'));s.value=15;s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'));closePop()});
 assert.equal(await p.evaluate(()=>Frames.order().total),2000);
 await click(p,'undo');assert.deepEqual(await p.evaluate(()=>Frames.order().times),lily.times);
 const h=await sig(p);
 await p.setInputFiles('#openFile',{name:'damaged.gif',mimeType:'image/gif',buffer:fs.readFileSync(out('interlaced.gif')).subarray(0,44)});
 await p.waitForSelector('#dialog[open]');await click(p,'accept');assert.equal((await sig(p)).art,h.art);
 const bad=await p.evaluate(async()=>{
  const tests=[[],[71,73,70,56,57,97,255,255,255,255,1,0,0,59]];
  return Promise.all(tests.map(a=>GifReader.decode(new File([new Uint8Array(a)],'bad.gif')).then(()=>false,()=>true)))
 });assert(bad.every(Boolean))
});
