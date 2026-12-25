'use strict';
const {run,assert,slide,stroke,snap}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(17000);
 const report=await p.evaluate(async()=>{
   const W=522,H=386,src=canvas(W,H),ctx=context(src);
   const pixels=c=>new Uint32Array(context(c).getImageData(0,0,W,H).data.buffer);
   const check=(ok,label)=>{if(!ok)throw Error(label)};
   function draw(){
     const im=ctx.createImageData(W,H);
     for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){
       const xx=Math.min(W-1-x,x);
       im.data[i]=xx%255;im.data[i+1]=y%255;im.data[i+2]=30+(xx%48)*4;im.data[i+3]=xx<=7?0:xx%12===0?128:255
     }
     ctx.putImageData(im,0,0)
   }
   draw();const a=pixels(src);
   useProject({width:W,height:H,layers:[layer('Deform',src)],active:0,background:null,name:'Liquify'},false);
   setTool('liquify');const native=stage.setPointerCapture;stage.setPointerCapture=()=>{};
   const params=brushes.liquify;params.size=141;params.opacity=.82;
   const mid={x:142,y:190};
   const make=(x,y,i)=>{const r=stage.getBoundingClientRect();return {target:surface,button:0,pointerType:'mouse',pointerId:71,clientX:r.left+offsetX+x*zoom,clientY:r.top+offsetY+y*zoom,timeStamp:1000+i*10,preventDefault(){}}};
   const timing=[];
   function test(mode,sy='off',cancel=false,origin=mid,tap=false){
     const label=[mode,sy,origin.x,origin.y,cancel,tap].join(' '),count=P.film.frames.length,prior=undoList.length;
     P.ruler=Rulers.normal({mode:sy,count:5,angle:17});params.mode=mode;
     const before=pixels(src);
     startPointer(make(origin.x,origin.y,0));check(gesture?.engine instanceof WarpBrush,label+' did not start');
     let e=make(origin.x,origin.y,1);
     if(!tap)for(let i=1;i<=10;i++){
       e=make(origin.x+i*4,origin.y+Math.sin(i*.11)*24,i);
       P.film.pending.t=i===4?-1000:performance.now()+500;
       const t=performance.now();updatePointer(e);flushPaint();
       if(sy==='off')timing.push(performance.now()-t)
     }
     stopGesture(cancel,e);flushPaint();clearTimeout(saveTimer);const out=pixels(src);
     const changed=out.reduce((sum,v,i)=>sum+(v!==before[i]),0);
     if(cancel||mode==='push'&&tap){
       check(!changed&&undoList.length===prior&&count===P.film.frames.length,label+' cancellation');
     }else{
       check(changed>20&&undoList.length===prior+1,label+' no deformation');
       if(sel){
          const n=out.reduce((sum,v,i)=>sum+(v!==before[i]&&!Marquee.within(sel,i%W,Math.floor(i/W))),0);check(!n,label+' leaked beyond mask')
       }
       if(A().alphaLock)check(out.every((v,i)=>v>>>24===before[i]>>>24),label+' alpha');
       if(sy==='vertical'){
         let errors=0,worst=0;
         for(let y=0;y<H;y++)for(let x=0;x<W/2;x++){
            const i=y*W+x,j=(y+1)*W-x-1;
            if(out[i]!==out[j]){errors++;for(let k=0;k<32;k+=8)worst=Math.max(worst,Math.abs((out[i]>>>k&255)-(out[j]>>>k&255)))}
         }
         check(worst<3,label+' asymmetric '+errors+' worst '+worst)
       }
       check(out[H*W-1]===a[H*W-1],label+' changed distant pixel');
       const live=P.film.drawImage(surface);check(P.film.prev.every((v,i)=>v===live[i]),label+' mismatch');
       travel(true);check(pixels(src).every((v,i)=>v===before[i]),label+' undo');
       travel(false);check(pixels(src).every((v,i)=>v===out[i]),label+' redo');
       travel(true)
     }
     const im=P.film.drawImage(surface);check(P.film.prev.every((v,i)=>im[i]===v),label+' replay');
     return out
   }
   let cases=0;
   const shift={};
   for(const mode of ['push','expand','pinch','right','left']){
     const tap=test(mode,'off',false,mid,true);cases++;
     const j=190*W+172;shift[mode]=[(tap[j]&255)-(a[j]&255),(tap[j]>>8&255)-(a[j]>>8&255)];
     test(mode);test(mode,'vertical');test(mode,'kaleido',true);test(mode,'radial',false,{x:.4,y:.4});cases+=4;
     A().alphaLock=true;selectRect(Marquee.combine({x:100,y:180,w:100,h:67},{x:130,y:194,w:33,h:20},'subtract'));
     test(mode);test(mode,'cross',true);cases+=2;
     selectRect(null);A().alphaLock=false
   }
   check(shift.expand[0]<-2&&shift.pinch[0]>2&&shift.left[1]>3&&shift.right[1]<-3,'direction mismatch '+JSON.stringify(shift));
   stage.setPointerCapture=native;clearTimeout(saveTimer);
   return {cases,shift,ordinaryMoveMs:timing.reduce((a,b)=>a+b,0)/timing.length}
 });
 console.log(JSON.stringify(report));
 await p.keyboard.press('q');
 await p.locator('#warpMode').selectOption('push');await slide(p,'brushSize',122);await slide(p,'brushAlpha',76);
 const undoCount=await p.evaluate(()=>undoList.length);
 await stroke(p,[[.23,.3],[.4,.42],[.45,.47]],18);
 assert.equal(await p.evaluate(()=>undoList.length),undoCount+1);
 await snap(p,'warp-study');
});
