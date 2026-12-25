/* GIF87a/89a to paint layers. Walk the directory first, check dimensions
   before allocating pixels, then decode one bounded frame at a time. */
const GifReader=(()=>{
 const check=(ok,what='The GIF is incomplete or damaged.')=>{if(!ok)throw Error(what)};
 function directory(a){
  let pos=0;
  function take(n){check(pos+n<=a.length);const b=a.subarray(pos,pos+n);pos+=n;return b}
  function byte(){check(pos<a.length);return a[pos++]}
  const word=()=>byte()|(byte()<<8);
  const str=n=>String.fromCharCode(...take(n));
  const table=b=>b&128?take(3*(2<<(b&7))):null;
  function skip(){
   let n;while((n=byte())!==0){pos+=n;check(pos<=a.length)}
  }
  check(/^GIF8[79]a$/.test(str(6)),'This file is not a GIF image.');
  const w=word(),h=word(),flags=byte(),bg=byte();byte();
  check(canFit(w,h,1),'This GIF exceeds the supported canvas size.');
  const palette=table(flags),frames=[];
  let loop=false,pending=null;
  while(pos<a.length){
   const type=byte();
   if(type===59)break;
   if(type===0)continue;
   if(type===33){
    const label=byte();
    if(label===249){
     check(byte()===4);
     const ctrl=byte(),wait=word()*10,index=byte();check(byte()===0);
     pending={delay:wait<20?100:wait,dispose:(ctrl>>2)&7,transparent:ctrl&1?index:-1}
    }else if(label===255){
     const n=byte();if(!n)continue;
     const tag=str(n);
     if((tag==='NETSCAPE2.0'||tag==='ANIMEXTS1.0')&&a[pos]===3&&a[pos+1]===1)loop=true;
     skip()
    }else{skip();if(label===1)pending=null}
    continue
   }
   check(type===44);
   const x=word(),y=word(),width=word(),height=word(),attr=byte();
   check(width&&height&&x+width<=w&&y+height<=h,'A GIF frame falls outside the canvas.');
   const colors=table(attr)||palette,minimum=byte();
   check(colors&&minimum>=1&&minimum<=8,'The GIF palette or code size is invalid.');
   const start=pos;skip();
   check(canFit(w,h,frames.length+1),'Use a GIF of up to 100 frames and 100 megapixels total. Import as a layer to use just the first image.');
   frames.push({x,y,width,height,colors,interlaced:!!(attr&64),minimum,start,delay:100,dispose:0,transparent:-1,...pending});
   pending=null
  }
  check(frames.length);
  return {w,h,bg,palette,frames,loop}
 }
 function decompress(a,frame){
  const {minimum,start,width,height}=frame;
  const clear=1<<minimum,stop=clear+1,count=width*height;
  const prefix=new Uint16Array(4096),suffix=new Uint8Array(4096),stack=new Uint8Array(4097);
  const result=new Uint8Array(count);
  let pos=start,blockEnd=start,bits=0,bitCount=0,offset=0;
  let next=stop+1,size=minimum+1,prev=-1,lead=0;
  while(offset<count){
   while(bitCount<size){
    if(pos===blockEnd){const n=a[pos++];check(n&&pos+n<=a.length);blockEnd=pos+n}
    bits|=a[pos++]<<bitCount;bitCount+=8
   }
   const word=bits&((1<<size)-1);
   bits>>>=size;bitCount-=size;
   if(word===clear){next=stop+1;size=minimum+1;prev=-1;continue}
   check(word!==stop&&word<=next&&word<4096);
   let k=word,n=0;
   if(k===next){check(prev!==-1);stack[n++]=lead;k=prev}
   while(k>=clear){
    check(k<next&&k>stop&&n<4096);
    stack[n++]=suffix[k];k=prefix[k]
   }
   stack[n++]=lead=k;
   check(offset+n<=count);
   while(n)result[offset++]=stack[--n];
   if(prev!==-1&&next<4096){
    prefix[next]=prev;suffix[next]=lead;
    if(++next>=(1<<size)&&size<12)size++
   }
   prev=word
  }
  return result
 }
 // Choose a time base that explains the rounded GIF timestamps. Prefer
 // the smallest exact frame rate, so 80/90/80 ms round-trips to 12 fps.
 function rate(frames){
  let best=null;
  for(let fps=1;fps<=30;fps++){
   let time=0,ticks=0,cost=0;const holds=[];
   for(const {delay} of frames){
    time+=delay;
    const hold=clamp(Math.round(time*fps/1000)-ticks,1,60);
    holds.push(hold);ticks+=hold;
    cost+=Math.max(0,Math.abs(time-ticks*1000/fps)-5.001)**2
   }
   if(!best||cost<best.cost)best={fps,holds,cost};
   if(!cost)break
  }
  return best
 }
 async function decode(file){
  check(file.size<=192*1024*1024,'This GIF exceeds 192 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const {w,h,bg,palette,frames,loop}=directory(bytes),{fps,holds}=rate(frames);
  const data=new ImageData(w,h),rgba=data.data,layers=[];
  const name=file.name.replace(/\.gif$/i,'').slice(0,100)||'GIF';
  function clear(f){
   const useColor=f.transparent<0&&palette&&bg*3+2<palette.length;
   for(let y=f.y;y<f.y+f.height;y++){
    const lo=(y*w+f.x)*4,end=lo+f.width*4;
    if(!useColor){rgba.fill(0,lo,end);continue}
    for(let i=lo;i<end;i+=4){
     rgba[i]=palette[bg*3];rgba[i+1]=palette[bg*3+1];rgba[i+2]=palette[bg*3+2];rgba[i+3]=255
    }
   }
  }
  if(frames[0].width!==w||frames[0].height!==h)clear({x:0,y:0,width:w,height:h,transparent:frames[0].transparent});
  try{
   for(let i=0;i<frames.length;i++){
    const f=frames[i],src=decompress(bytes,f),colors=f.colors;
    const keep=f.dispose===3?rgba.slice():null;
    let j=0;
    for(const [first,step] of (f.interlaced?[[0,8],[4,8],[2,4],[1,2]]:[[0,1]])){
     for(let y=first;y<f.height;y+=step){
      let k=((y+f.y)*w+f.x)*4;
      for(let x=0;x<f.width;x++,k+=4){
       const index=src[j++];if(index===f.transparent)continue;
       const p=index*3;check(p+2<colors.length);
       rgba[k]=colors[p];rgba[k+1]=colors[p+1];rgba[k+2]=colors[p+2];rgba[k+3]=255
      }
     }
    }
    const c=canvas(w,h),item=layer(frames.length>1?'Frame '+(i+1):name,c);
    context(c).putImageData(data,0,0);item.visible=!i;
    if(frames.length>1){item.hold=holds[i];item.delayMs=f.delay}
    layers.push(item);
    if(keep)rgba.set(keep);else if(f.dispose===2)clear(f);
    if(i%5===4)await new Promise(r=>setTimeout(r,0))
   }
  }catch(e){for(const item of layers)item.canvas.width=1;throw e}
  const project={name,width:w,height:h,background:null,active:0,layers};
  if(frames.length>1){
   project.motion={fps,mode:loop?'loop':'once',onion:false,tint:25};
  }
  return project
 }
 return {decode}
})();
