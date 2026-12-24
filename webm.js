/* Offline WebM writer. Each cluster starts at an absolute millisecond time.
   Cues point to real keyframes. A browser without a VP8 VideoEncoder uses
   the VP8 keyframe from lossily encoded WebP stills. */
const ReelVideo=(()=>{
 const id=hex=>Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
 const bytes=(v,n=1)=>{while(v>=256**n)n++;const b=new Uint8Array(n);for(let j=n-1;j>=0;j--){b[j]=v%256;v=Math.floor(v/256)}return b};
 const size=v=>{let n=1;while(v>=128**n-1)n++;const b=bytes(v,n);b[0]|=1<<(8-n);return b};
 const number=v=>{const b=new Uint8Array(8);new DataView(b.buffer).setFloat64(0,v);return b};
 const el=(tag,...parts)=>{const data=new Blob(parts);return new Blob([id(tag),size(data.size),data])};
 const int=(key,n)=>el(key,bytes(n));
 const check=signal=>{if(signal?.aborted)throw new DOMException('Export canceled','AbortError')};
 function timing(frames,speed=1){
  const times=[0];
  for(let i=0;i<frames.length;i++){
   const ms=Math.max(35,Math.round(frames[i].ms/speed));
   times.push(times[i]+ms+(i===frames.length-1?1100:0))
  }
  return times
 }
 function writer(w,h,times,space={}){
  // Canvas-to-VP8 usually uses BT.709. WebP is BT.601. Store the actual
  // encoder transform and range so readers need not infer it from size.
  const colour=el('55b0',int('55b1',space.matrix==='bt709'?1:6),int('55b9',space.fullRange?2:1),
    int('55ba',space.transfer==='bt709'?1:13),int('55bb',1));
  const head=el('1a45dfa3',int('4286',1),int('42f7',1),int('42f2',4),int('42f3',8),el('4282','webm'),int('4287',2),int('4285',2));
  const info=el('1549a966',int('2ad7b1',1000000),el('4d80','Soratelier'),el('5741','Soratelier'),el('4489',number(times.at(-1))));
  const tracks=el('1654ae6b',el('ae',int('d7',1),int('73c5',1),int('83',1),int('9c',0),el('86','V_VP8'),el('e0',int('b0',w),int('ba',h),colour)));
  const data=[info,tracks],cues=[];
  let offset=info.size+tracks.size,n=0;
  return {add(payload,time,key){
   if(n>=times.length-1||time!==times[n]||(!n&&!key))throw Error('The encoder returned an incomplete frame.');
   const block=new Uint8Array([0x81,0,0,0]);
   // Give each frame an exact duration so that the final painting stays up.
   const more=[];
   if(!key){const delta=times[n-1]-time;more.push(el('fb',bytes(65536+delta,2)))}
   const group=el('a0',el('a1',block,payload),int('9b',times[n+1]-time),...more);
   const cluster=el('1f43b675',int('e7',time),group);
   if(key)cues.push(el('bb',int('b3',time),el('b7',int('f7',1),int('f1',offset))));
   data.push(cluster);offset+=cluster.size;n++;
   if(offset>550*1024*1024)throw Error('Video exceeds 550 MB. Choose a faster speed or a shorter recording.')
  },finish(){
   if(n!==times.length-1)throw Error('Could not encode all frames.');
   const segment=el('18538067',...data,el('1c53bb6b',...cues));
   return new Blob([head,segment],{type:'video/webm'})
  }}
 }
 async function still(c){
  const blob=await toBlob(c,'image/webp');
  const a=new Uint8Array(await blob.arrayBuffer()),v=new DataView(a.buffer);
  for(let i=12;i+8<=a.length;){
   const len=v.getUint32(i+4,true);
   if(v.getUint32(i)===0x56503820&&len>10&&i+8+len<=a.length)return a.subarray(i+8,i+8+len);
   i+=8+len+(len&1)
  }
  throw Error('This device cannot encode VP8 video.')
 }
 // VP8 players that ignore container color metadata assume limited-range
 // BT.601. Feed the encoder the actual I420 planes in that color space.
 // Average each 2 x 2 block for chroma and composite alpha on white.
 function yuv(image,planes){
  const {width:w,height:h,data:a}=image,area=w*h;
  let u=area,v=area+area/4;
  for(let y=0;y<h;y+=2){
   for(let x=0,p=y*w;x<w;x+=2,p+=2){
    let R=0,G=0,B=0;
    for(let j=0;j<4;j++){
     const q=p+(j&1)+(j>=2?w:0),i=4*q,alpha=a[i+3];
     let r=a[i],g=a[i+1],b=a[i+2];
     if(alpha<255){const m=alpha/255;r=255-(255-r)*m;g=255-(255-g)*m;b=255-(255-b)*m}
     planes[q]=16+((16829*r+33039*g+6416*b+32768)>>16);
     R+=r;G+=g;B+=b
    }
    planes[u++]=128+((-9714*R-19070*G+28784*B+131072)>>18);
    planes[v++]=128+((28784*R-24103*G-4681*B+131072)>>18)
   }
  }
  return planes
 }
 async function exportVideo(track,speed,progress,signal,stillsOnly=false){
  const {w,h,frames}=track,times=timing(frames,speed);
  const reader=track.reader(),src=canvas(w,h),dest=canvas(w,h);
  const g=dest.getContext('2d',{alpha:false}),d=context(src);
  const draw=i=>{d.putImageData(reader.seek(i),0,0);g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(src,0,0)};
  const config={codec:'vp8',width:w,height:h,bitrate:Math.min(11000000,Math.max(1100000,w*h*6)),framerate:12,latencyMode:'quality'};
  try{
   if(!stillsOnly&&typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined'){
    let encoder,error;
    try{
     if((await VideoEncoder.isConfigSupported(config)).supported){
      let out;
      encoder=new VideoEncoder({output(chunk,meta){
       if(error)return;
       try{
        if(!out)out=writer(w,h,times,meta?.decoderConfig?.colorSpace);
        const payload=new Uint8Array(chunk.byteLength);chunk.copyTo(payload);
        out.add(payload,Math.round(chunk.timestamp/1000),chunk.type==='key')
       }catch(e){error=e}
      },error(e){error=e}});
      encoder.configure(config);
      const planes=new Uint8Array(w*h*1.5),colorSpace={matrix:'smpte170m',primaries:'bt709',transfer:'iec61966-2-1',fullRange:false};
      let keyAt=-Infinity;
      for(let i=0;i<frames.length;i++){
       check(signal);if(error)throw error;
       const f=new VideoFrame(yuv(reader.seek(i),planes),{format:'I420',codedWidth:w,codedHeight:h,colorSpace,
         timestamp:times[i]*1000,duration:(times[i+1]-times[i])*1000});
       const keyFrame=times[i]-keyAt>=2000||i===frames.length-1;
       if(keyFrame)keyAt=times[i];
       try{encoder.encode(f,{keyFrame})}finally{f.close()}
       if(encoder.encodeQueueSize>=6||i%8===7){
        while(encoder.encodeQueueSize>=5&&!error){check(signal);await new Promise(r=>setTimeout(r,5))}
        await new Promise(r=>setTimeout(r,0))
       }
       progress(i+1,frames.length)
      }
      await encoder.flush();check(signal);if(error)throw error;
      return out.finish()
     }
    }catch(e){
     check(signal);if(/550 MB/.test(e.message))throw e;
     // Retry in the software path, including on platforms that drop frames.
     progress(0,frames.length);
    }finally{if(encoder&&encoder.state!=='closed')encoder.close()}
   }
   const out=writer(w,h,times);
   for(let i=0;i<frames.length;i++){
    check(signal);draw(i);out.add(await still(dest),times[i],true);progress(i+1,frames.length)
   }
   check(signal);return out.finish()
  }finally{src.width=dest.width=1}
 }
 return {timing,exportVideo}
})();
