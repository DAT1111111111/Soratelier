const {run,out,assert,fs}=require('./kit.cjs');
run(async p=>{
 await p.goto('about:blank');
 await p.setContent('<input type=file><video muted playsinline preload="auto"></video><canvas width=128 height=128></canvas>');
 const file=process.argv[2]||'study.webm';
 await p.setInputFiles('input',out(file));
 const result=await p.evaluate(async()=>{
  const v=document.querySelector('video'),ctx=document.querySelector('canvas').getContext('2d',{willReadFrequently:true});
  const on=name=>new Promise((resolve,reject)=>{v.onerror=()=>reject(new Error(v.error?.message||'Decode failed'));v.addEventListener(name,()=>resolve(),{once:true})});
  const primed=on('loadeddata');v.src=URL.createObjectURL(document.querySelector('input').files[0]);await primed;
  const hashes=new Set();
  const sample=()=>{ctx.drawImage(v,0,0,128,128);const data=ctx.getImageData(0,0,128,128).data;let hash=0;for(let k=0;k<data.length;k++)hash=(Math.imul(hash,31)+data[k])>>>0;hashes.add(hash)};
  sample();for(const t of [.25,.67,.92]){const seeking=on('seeked');v.currentTime=v.duration*t;await seeking;sample()}
  const done=on('ended');await v.play();await done;
  const result=[v.videoWidth,v.videoHeight,v.duration,hashes.size,v.ended];
  URL.revokeObjectURL(v.src);return result
 });console.log('VP8 playback and seek',file,result);
 assert(result[0]>=120&&result[1]>=120&&result[2]>0&&result[3]>1&&result[4]);
});
