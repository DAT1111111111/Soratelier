/* Canvas time-lapse. We record only the composited painting, never a screen,
   pointer, application chrome, audio, or the contents of a hidden layer.
   XOR runs are their own inverse, so the player can seek both ways without
   rerunning brushes. The editable stack and the replay remain independent. */
const Reel=(()=>{
 const LIMIT=80*1024*1024,MAX_FRAMES=7200,MAX_EDGE=1280,MAX_WORK=192*1024*1024;
 const labels=['Start','Brush','Eraser','Smudge','Blur','Line','Rectangle','Ellipse','Gradient','Fill','Layer edit','Move','Undo','Redo','Resumed','Canvas','Sample layer','Clear','Edit'];
 const op={brush:1,eraser:2,smudge:3,blur:4,line:5,rect:6,circle:7,gradient:8,bucket:9,layer:10,move:11,undo:12,redo:13,resume:14,resize:15,sample:16,clear:17,edit:18};
 const ensure=(ok,s)=>{if(!ok)throw Error(s||'The timelapse track is damaged.')};
 const limit=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const dimensions=(w,h)=>{const scale=Math.min(1,MAX_EDGE/Math.max(w,h));return [w,h].map(v=>Math.max(2,Math.round(v*scale/2)*2))};
 function delta(a,b,tmp){
   const n=a.length;let p=0;
   // Each span is [pixel offset, count, xor...]. A high count bit indicates
   // a repeated xor value. Three or more unchanged pixels end a literal span.
   let i=0;
   while(i<n){
     while(i<n&&a[i]===b[i])i++;
     if(i===n)break;
     const start=i,code=(a[i]^b[i])>>>0;
     if(i+2<n&&code===((a[i+1]^b[i+1])>>>0)&&code===((a[i+2]^b[i+2])>>>0)){
       i+=3;while(i<n&&code===((a[i]^b[i])>>>0))i++;
       tmp[p++]=start;tmp[p++]=(i-start)|0x80000000;tmp[p++]=code;
     }else{
       tmp[p++]=start;const count=p++;
       do{
         tmp[p++]=a[i]^b[i];i++;
         if(i+2<n&&a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2])break
       }while(i<n&&p<=n+2);
       tmp[count]=i-start;
     }
     if(p>=n+2){
       tmp[0]=0;tmp[1]=n;for(let j=0;j<n;j++)tmp[j+2]=a[j]^b[j];
       return tmp.slice(0,n+2)
     }
   }
   return tmp.slice(0,p)
 }
 function apply(pixels,words,validate=false){
   let i=0,last=0;
   while(i<words.length){
     let p=words[i++];const flag=words[i++],count=flag&0x7fffffff,end=p+count;
     if(validate)ensure(p>=last&&count>0&&end<=pixels.length&&i+(flag>>>31?1:count)<=words.length);
     last=end;
     if(flag>>>31){const diff=words[i++];while(p<end)pixels[p++]^=diff}
     else while(p<end)pixels[p++]^=words[i++]
   }
 }
 function cost(words){
   let n=0;
   for(let k=0;k<words.length;){
    const count=words[k+1];n+=count&0x7fffffff;k+=2+(count>>>31?1:count)
   }
   return n
 }
 // Combine adjacent XOR changes without walking every untouched pixel for
 // every older stroke. A full raster pass is reserved for dense changes.
 function combine(list,first,last,work,zero,tmp,used){
   if(first===last)return list[first].words;
   const n=work.length,indices=[];
   for(let i=first;i<=last;i++){
    const words=list[i].words;apply(work,words);
    for(let k=0;k<words.length;){
      const start=words[k++],count=words[k++],end=start+(count&0x7fffffff);
      for(let j=start>>8;j<=((end-1)>>8);j++)if(!used[j]){indices.push(j);used[j]=1}
      k+=count>>>31?1:count
    }
   }
   if(indices.length>used.length*.26){
    const v=delta(zero,work,tmp);work.fill(0);used.fill(0);return v
   }
   indices.sort((a,b)=>a-b);
   const chunks=[];let total=0;
   for(let k=0;k<indices.length;k++){
    const lower=indices[k]*256;used[indices[k]]=0;
    while(k+1<indices.length&&indices[k+1]===indices[k]+1)used[indices[++k]]=0;
    const end=Math.min(n,(indices[k]+1)*256);
    const patch=delta(zero.subarray(lower,end),work.subarray(lower,end),tmp);
    for(let j=0;j<patch.length;){
      patch[j]+=lower;const count=patch[j+1];j+=2+(count>>>31?1:count)
    }
    work.fill(0,lower,end);chunks.push(patch);total+=patch.length
   }
   const joined=new Uint32Array(total);let p=0;
   for(const a of chunks){joined.set(a,p);p+=a.length}
   return joined
 }
 function frame(words,kind,ms,edit){return {words,kind,ms:Math.round(limit(ms,40,4000)),edit:!!edit}}
 function layerCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function changed(reel){
   if(typeof document==='undefined')return;
   const count=document.getElementById('replayCount'),button=document.getElementById('replayBtn');
   if(!button)return;
   const n=reel.frames.length-1;
   count.textContent=n>0?n>999?'999+':String(n):'';
   count.hidden=n<1;button.classList.toggle('paused',!reel.recording);
   button.title='Timelapse · '+(reel.recording?'Recording':'Paused')+' · '+Math.max(0,n)+' recorded changes (P)'
 }
 class Track{
   constructor(w,h){
     [this.w,this.h]=dimensions(w,h);
     this.frames=[];this.bytes=0;this.work=0;this.cached=null;this.recording=true;this.trimmed=false;
     this.pending=null;this.editFrames=0;
     this.c=layerCanvas(this.w,this.h);
     this.g=this.c.getContext('2d',{willReadFrequently:true});this.g.imageSmoothingQuality='medium';
     this.prev=new Uint32Array(this.w*this.h);
     this.tmp=new Uint32Array(this.prev.length+16)
   }
   layout(c){
     const {w,h}=this,z=Math.min(w/c.width,h/c.height);
     const nw=Math.max(1,Math.round(c.width*z)),nh=Math.max(1,Math.round(c.height*z));
     return {x:Math.round((w-nw)/2),y:Math.round((h-nh)/2),nw,nh,z}
   }
   drawImage(c){
     const {w,h,g}=this,{x,y,nw,nh,z}=this.layout(c);
     g.imageSmoothingQuality=z>=.5?'low':'medium';
     g.clearRect(0,0,w,h);g.drawImage(c,x,y,nw,nh);
     return new Uint32Array(g.getImageData(0,0,w,h).data.buffer)
   }
   // Map changed pixels into the fixed recording viewport. Keep the same
   // full-size transform for all rectangles, including fractional scaling.
   patches(c,regions){
     const {g,w,h,prev,tmp}=this,layout=this.layout(c),dst=[];
     const {x:ox,y:oy,nw,nh,z}=layout,sx=nw/c.width,sy=nh/c.height;
     const pad=z>=.5?2:5;
     for(const b of regions){
       const x=Math.max(0,ox+Math.floor(b.x*sx)-pad),y=Math.max(0,oy+Math.floor(b.y*sy)-pad);
       const u=Math.min(w,ox+Math.ceil((b.x+b.w)*sx)+pad),v=Math.min(h,oy+Math.ceil((b.y+b.h)*sy)+pad);
       if(u>x&&v>y)addArea(dst,{x,y,w:u-x,h:v-y})
     }
     if(!usefulAreas(dst,w,h))return null;
     if(!dst.length)return new Uint32Array(0);
     const rows=[];
     g.imageSmoothingQuality=z>=.5?'low':'medium';g.save();
     // Fractional resampling can round differently if its scanline starts
     // at a clip edge. Keep the full transform and read only affected pixels.
     if(nw===c.width&&nh===c.height){
       g.beginPath();for(const b of dst)g.rect(b.x,b.y,b.w,b.h);g.clip()
     }
     g.clearRect(0,0,w,h);g.drawImage(c,ox,oy,nw,nh);g.restore();
     for(const b of dst){
       const a=new Uint32Array(g.getImageData(b.x,b.y,b.w,b.h).data.buffer);
       for(let j=0,p=b.y*w+b.x;j<b.h;j++,p+=w)rows.push({p,a,off:j*b.w,end:p+b.w})
     }
     if(dst.length>1)rows.sort((a,b)=>a.p-b.p);
     let previous=0,k=0;
     for(const r of rows){
       const {a,end}=r,shift=r.off-r.p;
       let i=Math.max(r.p,previous);previous=Math.max(previous,end);
       while(i<end){
         while(i<end&&prev[i]===a[i+shift])i++;
         if(i>=end)break;
         const start=i,code=(prev[i]^a[i+shift])>>>0;
         tmp[k++]=i;const count=k++;
         if(i+2<end&&((prev[i+1]^a[i+1+shift])>>>0)===code&&((prev[i+2]^a[i+2+shift])>>>0)===code){
           i+=3;while(i<end&&((prev[i]^a[i+shift])>>>0)===code)i++;
           tmp[count]=(i-start)|0x80000000;tmp[k++]=code
         }else{
           do{
             tmp[k++]=prev[i]^a[i+shift];i++;
             if(i+2<end&&prev[i]===a[i+shift]&&prev[i+1]===a[i+1+shift]&&prev[i+2]===a[i+2+shift])break
           }while(i<end&&k<prev.length+2);
           tmp[count]=i-start
         }
         if(k>=prev.length+2)return null
       }
     }
     return tmp.slice(0,k)
   }
   init(c,sample){
     if(!this.frames.length){
       if(sample&&sample.layers?.length){
         const temp=layerCanvas(c.width,c.height),g=temp.getContext('2d',{willReadFrequently:true});
         g.fillStyle='#fff';g.fillRect(0,0,temp.width,temp.height);
         this.capture(temp,'start',true,500);
         for(const l of sample.layers){
           if(l.visible){g.drawImage(l.canvas,0,0);this.capture(temp,'sample',true,440)}
         }
         this.capture(c,'sample',true,440);temp.width=temp.height=1;
       }else this.capture(c,'start',true,550)
     }
     changed(this)
   }
   capture(c,key,edit=true,ms=165,areas=null){
     if(!this.recording&&this.frames.length)return false;
     const partial=!this.fullNext&&areas&&this.frames.length&&usefulAreas(areas,c.width,c.height);
     let words=partial?this.patches(c,partial):null;
     if(words)apply(this.prev,words);
     else{
       const now=this.drawImage(c);words=delta(this.prev,now,this.tmp);this.prev=now;this.fullNext=false
     }
     if(!words.length&&this.frames.length)return false;
     const f=frame(words,this.frames.length?(op[key]||18):0,ms,edit);
     if(this.pending){this.pending.frames.push(f);this.pending.bytes+=words.byteLength;return true}
     this.add(f);this.manage();changed(this);return true
   }
   add(f){
     this.cached=null;this.frames.push(f);this.bytes+=f.words.byteLength;this.work+=cost(f.words);if(f.edit&&this.frames.length>1)this.editFrames++
   }
   begin(regional=false){
     if(!this.recording||this.pending)return;
     this.pending={fullNext:this.fullNext,frames:[],bytes:0,areas:regional?[]:null,t:performance.now(),moved:0}
   }
   stroke(key,point){
     const p=this.pending;if(!p||p.frames.length>=55||p.bytes>14*1024*1024)return;
     const t=performance.now();
     if(p.pos)p.moved+=Math.hypot(point.x-p.pos.x,point.y-p.pos.y);
     p.pos=point;
     if(t-p.t<132&&p.moved<Math.max(30,Math.min(this.w,this.h)*.135))return;
     if(t-p.t<44)return;
     p.t=t;p.moved=0;
     flushPaint();this.capture(surface,key,false,85,p.areas);
     if(p.areas)p.areas.length=0
   }
   end(c,key,commit){
     const p=this.pending;if(!p){if(commit)this.capture(c,key);return}
     if(!commit){
       for(let i=p.frames.length-1;i>=0;i--)apply(this.prev,p.frames[i].words);
       this.fullNext=p.fullNext;this.pending=null;return
     }
     this.capture(c,key,true,p.frames.length?100:175,p.areas);
     this.pending=null;
     if(p.frames.length){p.frames.at(-1).edit=true;for(const f of p.frames)this.add(f)}
     this.manage();changed(this)
   }
   manage(){
     const old=this.frames;
     if(this.bytes<=LIMIT&&old.length<=MAX_FRAMES&&this.work<=MAX_WORK)return;
     // Under pressure first thin intermediate strokes, then progressively
     // thin older edits. Preserve both the first and most recent picture.
     const work=new Uint32Array(this.prev.length),blank=new Uint32Array(work.length);
     const used=new Uint8Array(Math.ceil(work.length/256));let level=2;
     do{
       this.frames=[];this.bytes=this.work=this.editFrames=0;
       const boundary=old.length-Math.min(60,Math.floor(old.length/4));
       let start=0;
       for(let i=0;i<old.length;i++){
         const f=old[i];
         if(i===0||i===old.length-1||i%level===0||(level===2&&i>boundary)){
            const words=combine(old,start,i,work,blank,this.tmp,used);
            if(words.length||i===0||i===old.length-1)this.add(frame(words,f.kind,Math.min(f.ms*1.25,500),f.edit));
            start=i+1
         }
       }
       level*=2
     }while(this.bytes>LIMIT*.84||this.frames.length>MAX_FRAMES*.8||this.work>MAX_WORK*.85);
     if(!this.trimmed&&typeof toast==='function')toast('Older replay frames were thinned to keep the project responsive.',4800);
     this.trimmed=true
   }
   reset(c){
     this.frames=[];this.editFrames=this.bytes=this.work=0;this.cached=null;this.pending=null;this.prev.fill(0);this.trimmed=false;
     this.capture(c,'start',true,550);changed(this)
   }
   pause(on,c){
     this.recording=!on;this.cached=null;
     if(!on)this.capture(c,'resume',true,270);
     changed(this)
   }
   reader(){
     const {w,h,frames}=this;
     const data=new ImageData(w,h),pixels=new Uint32Array(data.data.buffer);
     let i=-1;
     return {data,seek(to){
       to=limit(Math.round(to),0,frames.length-1);
       if(i>to*2+2){i=-1;pixels.fill(0)}
       while(i<to)apply(pixels,frames[++i].words);
       while(i>to)apply(pixels,frames[i--].words);
       return data
     }}
   }
   serialize(){
     if(this.frames.length===1&&this.recording&&!this.trimmed)return null;
     if(this.cached)return this.cached;
     const task=this.pack();
     this.cached=task;task.catch(()=>{if(this.cached===task)this.cached=null});
     return task
   }
   async pack(){
     const frames=this.frames.slice(),total=24+frames.length*8+this.bytes;
     const header=new Uint32Array([0x314d4954,this.w,this.h,frames.length,this.recording?1:0,this.trimmed?1:0]);
     const info={path:'timelapse/track.srt1',bytes:total};
     if(typeof packReplaySegments==='function'&&total>=128*1024){
       try{return {info,data:await packReplaySegments(header,frames)}}catch{
         // A desktop bridge failure must never make the painting unsavable.
         // The web encoder below emits the same SRT1 format.
       }
     }
     const buff=new ArrayBuffer(total),u32=new Uint32Array(buff);u32.set(header);
     let p=6;
     for(const f of frames){
       u32[p++]=f.words.length;u32[p++]=(f.ms<<8)|(f.edit?128:0)|f.kind;u32.set(f.words,p);p+=f.words.length
     }
     const data=new Uint8Array(await new Response(new Blob([buff]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
     return {info,data}
   }
 }
 async function restore(info,get){
   ensure(info?.path==='timelapse/track.srt1'&&Number.isInteger(info.bytes)&&info.bytes>=32&&info.bytes<=112*1024*1024&&info.bytes%4===0);
   const blob=await get(info.path,113*1024*1024);
   const stream=new Blob([blob]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
   const a=new Uint8Array(info.bytes);let p=0;
   try{
     while(true){const r=await stream.read();if(r.done)break;ensure(p+r.value.byteLength<=a.length);a.set(r.value,p);p+=r.value.length}
   }catch(err){await stream.cancel().catch(()=>{});throw err}
   ensure(p===info.bytes);
   const d=new Uint32Array(a.buffer),[tag,w,h,n,rec,thin]=d;
   ensure(tag===0x314d4954&&w>=2&&h>=2&&w<=MAX_EDGE&&h<=MAX_EDGE&&w%2===0&&h%2===0&&n>=1&&n<=MAX_FRAMES+64&&rec<=1&&thin<=1);
   const r=new Track(w,h);r.recording=!!rec;r.trimmed=!!thin;p=6;
   let expanded=0;
   for(let i=0;i<n;i++){
     const size=d[p++],header=d[p++],kind=header&127,edit=header&128,ms=header>>>8;
     ensure(size<=w*h+2&&p+size<=d.length&&ms>=40&&ms<=4000&&kind<labels.length);
     const words=d.subarray(p,p+size);p+=size;
     for(let k=0;k<words.length;){const count=words[k+1];expanded+=count&0x7fffffff;ensure(expanded<=1200000000);k+=2+(count>>>31?1:count)}
     apply(r.prev,words,true);r.add(frame(words,kind,ms,edit))
   }
   // Reconcile any rasterization differences on the first edit after opening.
   ensure(p===d.length);r.fullNext=true;return r
 }
 return {Track,restore,labels,changed};
})();
