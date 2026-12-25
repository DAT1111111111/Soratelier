const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const engine=Function(fs.readFileSync(path.join(__dirname,'../src/studio/motion-gif.js'),'utf8')+'\nreturn MotionGIF')();
async function test(){
 fs.mkdirSync(path.join(__dirname,'../test-output'),{recursive:true});
 const output=name=>path.join(__dirname,'../test-output',name);
 const d=131,e=91,back=new Uint8ClampedArray(d*e*4);
 for(let i=0;i<d*e;i++)back.set([250+i%6,246+i%4,253,255],i*4);
 const a=[1,22,22,51,0].map((x,i)=>{
  const data=back.slice();
  for(let row=2;row<12;row++)data.fill(23,4*(row*d+x),4*(row*d+x)+3);
  fs.writeFileSync(output('opaque'+i+'.rgba'),data);return {data}
 });
 const clip={w:d,h:e,alpha:false,loop:false,frames:a,times:[0,150,320,560,710,1030],reader:()=>({seek:i=>a[i]})};
 const result=await engine.encode(clip,()=>{},{aborted:false});
 fs.writeFileSync(output('opaque.gif'),Buffer.from(await result.arrayBuffer()));
 const w=513,h=317,frames=[0,1,2,3,4],times=[0,90,180,370,460,760];
 const list=frames.map(i=>{
  const data=new Uint8ClampedArray(w*h*4);let seed=8772+i;
  for(let p=0;p<w*h;p++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const x=p%w,y=p/w|0,v=i===0?0:i===1?(seed>>>24)%255:i===2?(y+x)%16:i===3?(y*3+x)%255:7;
   data.set([32*(v%8),32*((v>>3)%8),64*(v>>6),i===2&&x<300||i===4?0:255],p*4);
  }
  fs.writeFileSync(output('pal'+i+'.rgba'),data);return {data}
 });
 const track={w,h,frames,times,reader:()=>({seek:i=>list[i]})};
 const blob=await engine.encode(track,()=>{},{aborted:false});
 assert(blob.size>100000);
 fs.writeFileSync(output('palette-check.gif'),Buffer.from(await blob.arrayBuffer()));
 console.log('encoded',blob.size,'and',result.size);
 const c=new AbortController();c.abort();
 await assert.rejects(engine.encode(track,()=>{},c.signal),{name:'AbortError'});
}
test().catch(e=>{console.error(e);process.exitCode=1});
