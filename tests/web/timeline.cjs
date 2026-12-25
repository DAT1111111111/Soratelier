const {run,assert}=require('./kit.cjs');
run(async p=>{
 const res=await p.evaluate(async()=>{
  const crc=im=>IPV.crc(im.data);
  const check=(yes,label)=>{if(!yes)throw Error(label)};
  const results={};
  const verify=async(t,c,name)=>{
   const s=performance.now(),n=t.frames.length,reader=t.reader(),prev=IPV.crc(new Uint8Array(t.prev.buffer));
   check(crc(reader.seek(n-1))===prev,name+' final');
   const known=Array.from({length:Math.min(n,32)},(_,j)=>Math.round(j*(n-1)/(Math.min(n,32)-1)));
   const hashes=known.map(i=>crc(reader.seek(i)));
   for(let j=known.length-1;j>=0;j--)check(crc(reader.seek(known[j]))===hashes[j],name+' reverse '+known[j]);
   for(let j=0;j<known.length;j++){const ix=(j*13+3)%known.length;check(crc(reader.seek(known[ix]))===hashes[ix],name+' random')}
   const job=t.serialize();check(t.serialize()===job,'cache');
   const enc=await job;
   const decoded=await Reel.restore(enc.info,()=>enc.data);
   const restored=decoded.reader();
   for(let j=0;j<known.length;j++)check(crc(restored.seek(known[j]))===hashes[j],name+' restored '+known[j]);
   check(decoded.frames.length===n&&decoded.bytes===t.bytes&&decoded.work===t.work,name+' sizes');
   check(crc(restored.seek(n-1))===IPV.crc(new Uint8Array(t.drawImage(c).buffer)),name+' matches source');
   results[name]={ms:Math.round(performance.now()-s),n,bytes:t.bytes,compressed:enc.data.length,trimmed:t.trimmed,pixels:t.work}
  };
  let seed=92819;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed};
  {
   const t=new Reel.Track(126,96),c=canvas(126,96),g=context(c);t.init(c);
   const start=performance.now();
   for(let i=0;i<7350;i++){
    g.fillStyle='#'+(rand()&0xffffff).toString(16).padStart(6,'0');g.fillRect(rand()%126,rand()%96,1+rand()%8,1+rand()%8);
    t.capture(c,'brush',i%4===3,85)
   }
   results.strokeSessionMs=Math.round(performance.now()-start);
   check(t.trimmed&&t.frames.length<7200,'long session');await verify(t,c,'sparse')
  }
  {
   const t=new Reel.Track(512,512),c=canvas(512,512),g=context(c);t.init(c);
   const data=g.createImageData(c.width,c.height),u=new Uint32Array(data.data.buffer);
   for(let i=0;i<88;i++){for(let k=0;k<u.length;k++)u[k]=rand()|0xff000000;g.putImageData(data,0,0);t.capture(c,'layer')}
   check(t.trimmed&&t.bytes<=80*1024*1024,'memory cap');await verify(t,c,'dense')
  }
  {
   const t=new Reel.Track(1080,1080),c=canvas(1080,1080),g=context(c);t.init(c);
   for(let i=0;i<185;i++){g.fillStyle='hsl('+((i*71)%360)+' 90% 50%)';g.fillRect(0,0,1080,1080);t.capture(c,'layer')}
   check(t.trimmed&&t.work<=192*1024*1024,'repeated cap');await verify(t,c,'flat')
  }
  {
   const t=new Reel.Track(60,60),c=canvas(60,60),g=context(c);t.init(c);
   g.fillRect(0,0,10,60);t.capture(c,'brush');const enc=t.serialize();
   g.fillRect(20,0,20,60);t.capture(c,'smudge');const later=t.serialize();
   check(enc!==later,'stale snapshot');const frozen=await enc;const thawed=await Reel.restore(frozen.info,()=>frozen.data);
   check(thawed.frames.length===2,'torn save');
   g.fillStyle='#ff0088';t.begin();g.fillRect(10,10,10,10);t.capture(c,'brush');t.end(c,'brush',false);check(!t.pending&&t.frames.length===3,'cancel leaked');
   t.pause(true,c);t.reset(c);check(!t.recording&&t.frames.length===1,'paused clear');
   const e=await t.serialize();check(!!e,'disabled persists');const q=await Reel.restore(e.info,()=>e.data);
   check(!q.recording&&q.frames.length===1,'restored paused');q.pause(false,c);check(!q.serialize(),'fresh baseline');
   results.snapshotAndReset=true
  }
  return results
 });console.log(JSON.stringify(res));assert.equal(res.snapshotAndReset,true)
});
