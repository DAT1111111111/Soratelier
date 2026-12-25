'use strict';
const {run,assert}=require('./kit.cjs');
run(async p=>{
 const report=await p.evaluate(()=>{
   const width=857,height=631;
   const base=canvas(width,height),g=context(base);
   const grad=g.createLinearGradient(0,0,width,height);
   grad.addColorStop(0,'#b573619d');grad.addColorStop(.48,'#62cffa8b');
   grad.addColorStop(.5,'#ffffea44');grad.addColorStop(1,'#817698ee');
   g.fillStyle=grad;g.fillRect(0,0,width,height);
   const make=()=>copyCanvas(base);
   const native=stage.setPointerCapture;stage.setPointerCapture=()=>{};
   const tests=[],originalRandom=Math.random;
   for(const [idx,k] of [...Object.keys(presets),'eraser','smudge','blur'].entries()){
     const kind=idx>=Object.keys(presets).length?k:'brush';
     let original=null;
     const modes=['off','vertical','mirror','radial','kaleido','cross'];
     const mode=modes[idx%6],times={};
     for(const batch of [1,6,17]){
       let state=1959;
       Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
       const img=make();
       useProject({width,height,layers:[layer('Wet',img)],active:0,name:'Coalesced',background:null},false);
       preset=kind==='brush'?k:'pen';setTool(kind);
       P.ruler=Rulers.normal({mode,count:5,angle:26});
       brush().size=kind==='brush'?26:57;setColor('#457bf9');
       const box=stage.getBoundingClientRect();
       function point(i){
         const j=i===42||i===51?i-1:i;
         return {button:0,preventDefault(){},pointerType:'pen',pointerId:222,target:surface,
           clientX:box.left+offsetX+zoom*(240+j*2.67+12*Math.sin(j*.145)),clientY:box.top+offsetY+zoom*(172+j*1.77+63*Math.sin(j*.1)),
           pressure:.12+.87*(.5-.5*Math.cos(j*.12)),timeStamp:2000+j*3}
       }
       const start=performance.now();startPointer(point(0));
       for(let i=1;i<=102;i+=batch){
        const samples=[];for(let n=i;n<=102&&n<i+batch;n++)samples.push(point(n));
        const last={...samples.at(-1),getCoalescedEvents:()=>samples};
        P.film.pending.t=performance.now()+500;
        updatePointer(last);flushPaint()
       }
       stopGesture(false,point(103));flushPaint();clearTimeout(saveTimer);
       times[batch]=performance.now()-start;
       const current=new Uint32Array(context(img).getImageData(0,0,width,height).data.buffer);
       if(batch===1)original=current;
       else{
         let d=0;for(let i=0;i<current.length;i++)d+=current[i]!==original[i];
         if(d)throw Error(k+' with '+mode+' at batch size '+batch+' differs at '+d+' pixels')
       }
     }
     tests.push({k,mode,times})
   }
   stage.setPointerCapture=native;Math.random=originalRandom;
   return {cases:tests.length,ms:[1,6,17].map(n=>Math.round(tests.reduce((s,r)=>s+r.times[n],0)))}
 });
 console.log(report);assert(report.cases===25)
});
