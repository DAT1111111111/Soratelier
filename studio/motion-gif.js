/* Offline GIF89a. A local palette for each frame keeps saturated animation
   colors. For opaque animation only the changed rectangle is encoded, so
   static paint keeps its original colors. Cumulative times prevent drift. */
const MotionGIF=(()=>{
 const text=s=>new TextEncoder().encode(s);
 function exact(rgba,reserve){
  const seen=new Map(),palette=new Uint8Array(768),pixels=new Uint8Array(rgba.length/4);
  let transparent=reserve,unique=reserve?1:0;
  for(let i=0,j=0;i<pixels.length;i++,j+=4){
   if(rgba[j+3]<128){if(!reserve)return null;continue}
   const key=(rgba[j]<<16)|(rgba[j+1]<<8)|rgba[j+2];
   let id=seen.get(key);
   if(id===undefined){
    if(unique>=256)return null;
    id=unique++;seen.set(key,id);
    palette[id*3]=rgba[j];palette[id*3+1]=rgba[j+1];palette[id*3+2]=rgba[j+2]
   }
   pixels[i]=id
  }
  return {pixels,palette,transparent}
 }
 function colors(rgba,reserve){
  const match=exact(rgba,reserve);if(match)return match;
  const hist=new Uint32Array(32768),rr=new Uint32Array(32768),gg=new Uint32Array(32768),bb=new Uint32Array(32768);
  const cells=[];let transparent=reserve;
  const key=(r,g,b)=>((r&248)<<7)|((g&248)<<2)|(b>>3);
  for(let i=0;i<rgba.length;i+=4){
   const a=rgba[i+3];
   if(a<128){transparent=true;continue}
   const r=rgba[i],g=rgba[i+1],b=rgba[i+2],n=key(r,g,b);
   if(!hist[n]++)cells.push(n);
   rr[n]+=r;gg[n]+=g;bb[n]+=b
  }
  const palette=new Uint8Array(768),ids=new Uint8Array(32768);
  const first=transparent?1:0;
  const groups=[];
  function group(lo,hi){
   let count=0,r0=32,g0=32,b0=32,r1=0,g1=0,b1=0;
   for(let i=lo;i<hi;i++){
    const k=cells[i],r=k>>10,g=(k>>5)&31,b=k&31;
    count+=hist[k];r0=Math.min(r0,r);r1=Math.max(r1,r);g0=Math.min(g0,g);g1=Math.max(g1,g);b0=Math.min(b0,b);b1=Math.max(b1,b)
   }
   const red=(r1-r0)*.87,green=g1-g0,blue=(b1-b0)*.75;
   const longest=Math.max(red,green,blue);
   return {lo,hi,shift:longest===red?10:longest===green?5:0,count,score:longest*Math.sqrt(count)}
  }
  if(cells.length<=256-first){
   for(let i=0;i<cells.length;i++)groups.push({lo:i,hi:i+1,count:hist[cells[i]]})
  }else{
   groups.push(group(0,cells.length));
   while(groups.length<256-first){
    let pick=-1,score=0;
    for(let i=0;i<groups.length;i++)if(groups[i].score>score){pick=i;score=groups[i].score}
    if(pick<0)break;
    const {lo,hi,shift,count}=groups[pick];
    const part=cells.slice(lo,hi).sort((a,b)=>((a>>shift)&31)-((b>>shift)&31));
    for(let i=lo;i<hi;i++)cells[i]=part[i-lo];
    let mid=lo,sum=0;
    while(mid<hi-1&&sum<count/2)sum+=hist[cells[mid++]];
    groups[pick]=group(lo,mid);groups.push(group(mid,hi))
   }
  }
  groups.forEach(({lo,hi,count},j)=>{
   let r=0,g=0,b=0;
   for(let i=lo;i<hi;i++){const k=cells[i];r+=rr[k];g+=gg[k];b+=bb[k];ids[k]=j+first}
   const p=(j+first)*3;
   palette[p]=Math.round(r/count);palette[p+1]=Math.round(g/count);palette[p+2]=Math.round(b/count)
  });
  if(cells.length>groups.length){
   for(const k of cells){
    const r=rr[k]/hist[k],g=gg[k]/hist[k],b=bb[k]/hist[k];
    let lowest=Infinity;
    for(let j=first*3;j<(groups.length+first)*3;j+=3){
     const dr=r-palette[j],dg=g-palette[j+1],db=b-palette[j+2];
     const distance=2*dr*dr+3*dg*dg+db*db;
     if(distance<lowest){lowest=distance;ids[k]=j/3}
    }
   }
  }
  const pixels=new Uint8Array(rgba.length/4);
  for(let i=0;i<pixels.length;i++){
   const j=i*4;pixels[i]=rgba[j+3]<128?0:ids[key(rgba[j],rgba[j+1],rgba[j+2])]
  }
  return {pixels,palette,transparent}
 }
 function compress(bytes){
  // GIF code words are packed least significant bit first into 255-byte blocks.
  const out=new Uint8Array(bytes.length*2+32),dict=new Map();
  let size=9,next=258,bits=0,n=0,offset=1,block=1;
  out[0]=8;offset++;
  function put(value){
   out[offset++]=value;
   if(offset===block+256){out[block]=255;block=offset++}
  }
  function send(code){
   bits|=code<<n;n+=size;
   while(n>=8){put(bits&255);bits>>>=8;n-=8}
   if(next===(1<<size)&&size<12)size++
  }
  send(256);
  let left=bytes[0];
  for(let i=1;i<bytes.length;i++){
   const value=bytes[i],id=(left<<8)|value,known=dict.get(id);
   if(known!==undefined){left=known;continue}
   send(left);
   if(next<4096)dict.set(id,next++);
   else{send(256);dict.clear();size=9;next=258}
   left=value
  }
  send(left);send(257);if(n)put(bits&255);
  const tail=offset-block-1;out[block]=tail;
  if(tail)out[offset++]=0;
  return out.subarray(0,offset)
 }
 // Disposal 1 retains opaque paper. A zero palette index means the decoded
 // pixel can be reused. Transparent paper needs disposal 2 and full frames.
 function difference(data,previous,w,h){
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   if(previous[i]===data[i])continue;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=y
  }
  if(right<0)return {x:0,y:0,width:1,height:1,rgba:new Uint8Array(4)};
  const width=right-left+1,height=bottom-top+1;
  const rect=new Uint32Array(width*height);
  for(let y=top,j=0;y<=bottom;y++){
   let i=y*w+left;
   for(let x=0;x<width;x++,i++,j++)if(previous[i]!==data[i])rect[j]=data[i]
  }
  return {x:left,y:top,width,height,rgba:new Uint8Array(rect.buffer)}
 }
 async function encode(track,progress,signal){
  const {w,h,frames,times}=track,word=k=>[k&255,k>>8];
  const chunks=[text('GIF89a'),Uint8Array.of(...word(w),...word(h),240,0,0,0,0,0,255,255,255)];
  if(track.loop!==false)chunks.push(Uint8Array.of(33,255,11),text('NETSCAPE2.0'),Uint8Array.of(3,1,0,0,0));
  const reader=track.reader(),delta=track.alpha===false;let length=0,previous;
  for(let i=0;i<frames.length;i++){
   if(signal.aborted)throw new DOMException('Export canceled','AbortError');
   const rgba=reader.seek(i).data,raw=new Uint32Array(rgba.buffer,rgba.byteOffset,rgba.byteLength/4);
   const area=previous?difference(raw,previous,w,h):{x:0,y:0,width:w,height:h,rgba};
   const {palette,pixels,transparent}=colors(area.rgba,!delta||!!previous);
   if(delta)previous=raw.slice();
   const delay=Math.max(2,Math.round(times[i+1]/10)-Math.round(times[i]/10));
   const data=compress(pixels);length+=data.length+800;
   if(length>192*1024*1024)throw Error('This GIF exceeds 192 MB. Use a smaller size or export a video.');
   chunks.push(Uint8Array.of(33,249,4,(delta?4:8)+Number(transparent),...word(delay),0,0,
     44,...word(area.x),...word(area.y),...word(area.width),...word(area.height),135),palette,data);
   progress(i+1,frames.length);
   await new Promise(r=>setTimeout(r,0))
  }
  if(signal.aborted)throw new DOMException('Export canceled','AbortError');
  return new Blob([...chunks,Uint8Array.of(59)],{type:'image/gif'})
 }
 return {encode}
})();
