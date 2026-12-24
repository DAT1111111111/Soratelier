// Immutable completed runs of timeline frames can be reused between saves.
// Z_SYNC_FLUSH gives a byte boundary between segments. Keep one zlib envelope
// so the browser and 2.0 readers can inflate the whole track unmodified.
const packReplaySegments=(()=>{
 const cache=new WeakMap(),mod=65521;
 function sums(bytes){
  let a=1,b=0;
  for(let i=0;i<bytes.length;){
    const end=Math.min(i+5552,bytes.length);while(i<end){a+=bytes[i++];b+=a}
    a%=mod;b%=mod
  }
  return {a,b}
 }
 async function segment(frames,start,end,size){
   const u=new Uint32Array(size/4);let p=0;
   for(let i=start;i<end;i++){
    const f=frames[i];u[p++]=f.words.length;u[p++]=(f.ms<<8)|(f.edit?128:0)|f.kind;u.set(f.words,p);p+=f.words.length
   }
   const raw=new Uint8Array(u.buffer),adler=sums(raw);
   const data=new Uint8Array(await soraDesktop.deflateSegment(raw.buffer));
   if(!data||data.length<4||data.at(-1)!==255||data.at(-2)!==255||data.at(-3)!==0||data.at(-4)!==0)throw Error('Incomplete replay segment.');
   return {...adler,data,size}
 }
 return async function pack(header,frames){
   const groups=[];
   for(let i=0;i<frames.length;){
    const start=i;
    let size=0;
    while(i<frames.length&&size<384*1024)size+=8+frames[i++].words.byteLength;
    const first=frames[start],last=frames[i-1];
    let item=cache.get(first);
    if(!item||item.last!==last||item.bytes!==size){
      item={last,bytes:size};cache.set(first,item);
      // Launch at most two large jobs at once, even on the first save.
      const gate=groups.length>=2?groups[groups.length-2]:null,end=i;
      item.result=gate?gate.then(()=>segment(frames,start,end,size)):segment(frames,start,end,size);
      item.result.catch(()=>{if(cache.get(first)===item)cache.delete(first)})
    }
    groups.push(item.result)
   }
   const payloads=await Promise.all(groups),raw=new Uint8Array(header.buffer);
   if(raw.length!==24)throw Error('Invalid replay header.');
   const out=new Uint8Array(7+raw.length+payloads.reduce((n,d)=>n+d.data.length,0)+9);
   out.set([0x78,0x9c,0,24,0,231,255]);out.set(raw,7);
   let pos=7+raw.length,{a,b}=sums(raw);
   for(const block of payloads){
    out.set(block.data,pos);pos+=block.data.length;
    b=(b+block.b+block.size*(a-1)+mod*256)%mod;
    a=(a+block.a-1+mod)%mod
   }
   out.set([1,0,0,255,255],pos);
   new DataView(out.buffer).setUint32(pos+5,((b<<16)|a)>>>0);
   return out
 }
})();
