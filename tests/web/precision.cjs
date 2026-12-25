'use strict';
const {run,assert}=require('./kit.cjs');
run(async p=>{
 const result=await p.evaluate(async()=>{
   let assertions=0;
   function ok(v,label){assertions++;if(!v)throw Error(label)}
   const rgba=c=>context(c).getImageData(0,0,c.width,c.height).data;
   const raw=c=>new Uint32Array(rgba(c).buffer),crc=c=>IPV.crc(rgba(c)),same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
   const W=419,H=303,L=canvas(W,H),ctx=context(L),below=layer('Sky',canvas(W,H));
   context(below.canvas).fillStyle='#eda248';context(below.canvas).fillRect(0,0,W,H);
   ctx.fillStyle='#327dc5';ctx.fillRect(10,10,118,160);ctx.fillRect(229,12,72,172);
   ctx.fillStyle='#4084ce';ctx.fillRect(128,40,25,25);ctx.clearRect(81,70,15,17);
   useProject({width:W,height:H,layers:[below,layer('Colors',L)],active:1,name:'Contour QA',background:null},false);
   const M=Marquee,has=M.within,count=s=>!s?0:s.mask?s.mask.reduce((a,b)=>a+(b?1:0),0):s.w*s.h;
   const connected=M.wand(L,30,31,0,true);
   ok(connected.x===10&&connected.w===118&&connected.h===160,'wand bounds');
   ok(count(connected)===118*160-15*17&&!has(connected,92,73),'wand preserves holes');
   ok(count(M.wand(L,30,31,14,true))===count(connected)+625,'tolerance');
   ok(count(M.wand(L,30,31,0,false))===count(connected)+72*172,'noncontiguous islands');
   ok(count(M.wand(L,0,0,0,true))===W*H-118*160-625-72*172,'transparent flood');
   ok(count(M.wand(L,0,0,255,true))===W*H,'max tolerance');
   // Compare the scanline implementation with a plain four-neighbor queue.
   let seed=93;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
   for(let k=0;k<32;k++){
     const w=51,h=29,c=canvas(w,h),g=context(c),img=g.createImageData(w,h);
     for(let i=0;i<w*h;i++)img.data[i*4+3]=rand()<(k%11)/12?255:0;
     g.putImageData(img,0,0);const a=raw(c),i=rand()*a.length|0;
     const q=[i],used=new Set([i]);
     for(const v of q)for(const n of [v-1,v+1,v-w,v+w]){
       if(n>=0&&n<a.length&&!used.has(n)&&a[v]===a[n]&&Math.abs(v%w-n%w)<=1){q.push(n);used.add(n)}
     }
     const sel=M.wand(c,i%w,i/w|0,0,true);
     ok(count(sel)===q.length&&q.every(n=>has(sel,n%w,n/w|0)),'wand connectivity '+k)
   }
   const triangle=M.polygon([{x:18,y:22},{x:351,y:37},{x:188,y:273}]);
   ok(has(triangle,202,91)&&!has(triangle,323,239),'freehand triangle');
   const square={x:110,y:85,w:103,h:62},s=M.combine(triangle,square,'subtract');
   ok(!has(s,176,104)&&has(s,220,115),'subtraction hole');
   ok(count(M.combine(s,square,'add'))===count(s)+square.w*square.h,'addition');
   ok(count(M.combine(triangle,square,'intersect'))===count(triangle)-count(s),'intersection');
   selectRect(s);M.invert();ok(count(sel)===W*H-count(s),'invert');M.invert();ok(count(sel)===count(s),'double invert');
   // Real pointer handlers, with explicit geometry to make boundary cases exact.
   const native=stage.setPointerCapture;stage.setPointerCapture=()=>{};
   const ev=(x,y,i=1,extra={})=>{const r=stage.getBoundingClientRect();return {clientX:r.left+offsetX+x*zoom,clientY:r.top+offsetY+y*zoom,button:0,pointerId:88,pointerType:'pen',timeStamp:1000+i*8,pressure:.76,target:surface,preventDefault(){},...extra}};
   function drag(key,a,b,cancel=false,extra={}){
     setTool(key);startPointer(ev(...a,1,extra));
     if(!gesture){clearTimeout(saveTimer);return}
     for(let j=1;j<25;j++)updatePointer(ev(a[0]+(b[0]-a[0])*j/25,a[1]+(b[1]-a[1])*j/25,j+1,extra));
     stopGesture(cancel,ev(...b,30,extra));flushPaint();clearTimeout(saveTimer)
   }
   M.state.visible=false;M.state.tolerance=0;M.state.connected=true;drag('wand',[31,31],[31,31]);
   ok(count(sel)===count(connected),'wand pointer');
   drag('wand',[232,15],[232,15],false,{shiftKey:true});ok(count(sel)===count(connected)+72*172,'shift wand');
   drag('wand',[232,15],[232,15],false,{altKey:true});ok(count(sel)===count(connected),'alt wand');
   const n=count(sel);drag('lasso',[30,30],[200,120],true);ok(count(sel)===n,'lasso cancellation');
   M.state.visible=true;drag('wand',[1,1],[1,1]);ok(has(sel,0,0)&&!has(sel,20,30),'merged wand');
   const gradient=ctx.createLinearGradient(0,0,W,H);gradient.addColorStop(0,'#032594');gradient.addColorStop(1,'#ea4059');
   ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);ctx.fillStyle='#2789e1';ctx.fillRect(0,0,156,180);
   invalidateLayer(L);render();P.film.reset(surface);
   const before=raw(L);selectRect(s);setColor('#ffac16');tolerance=255;
   let edits=0;
   for(const tool of ['brush','eraser','smudge','blur','bucket','line','gradient','rect','circle','liquify','clear']){
     const prior=undoList.length;
     if(tool==='clear')clearPixels();
     else drag(tool,tool==='bucket'?[67,59]:[2,54],[390,78]);
     flushPaint();
     const after=raw(L);let changed=0,outside=0;
     for(let i=0;i<before.length;i++)if(before[i]!==after[i]){changed++;if(!has(s,i%W,i/W|0))outside++}
     ok(changed>0&&outside===0,tool+' leaked '+outside+' changed '+changed);
     ok(undoList.length===prior+1,tool+' history');
     ok(same(P.film.prev,P.film.drawImage(surface)),tool+' replay');
     travel(true);ok(same(raw(L),before),tool+' undo');
     travel(false);ok(same(raw(L),after),tool+' redo');
     travel(true);edits++
   }
   copyPixels(true);ok(!raw(L)[56*W+89]&&raw(L)[100*W+175]===before[100*W+175],'cut mask');
   pastePixels();ok(!sel&&P.layers.length===3,'paste as layer');
   const pasted=raw(A().canvas);ok(pasted[56*W+89]===before[56*W+89]&&pasted[100*W+175]===0,'pasted mask');
   travel(true);travel(true);selectRect(s);
   drag('move',[89,56],[110,92]);ok(has(sel,110,92)&&!has(sel,196,136),'moving mask and hole');
   const afterMove=raw(L);ok(afterMove[92*W+110]===before[56*W+89],'moving pixels');
   travel(true);ok(same(raw(L),before)&&sel===s,'undo move restores mask');
   travel(false);ok(same(raw(L),afterMove)&&has(sel,110,92),'redo move');
   stage.setPointerCapture=native;clearTimeout(saveTimer);return {assertions,edits}
 });
 console.log(result);assert(result.assertions>=95)
});
