'use strict';
const {run,save,assert,file}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(35000);
 const r=await p.evaluate(async()=>{
   const W=134,H=95;
   const l=layer('Sky 海',canvas(W,H)),g=context(l.canvas);g.fillStyle='#397fb0';g.fillRect(4,2,120,91);
   useProject({width:W,height:H,background:'#ffffff',layers:[l],active:0,name:'Sky'},false);
   groupActive();LayerMasks.add();chooseLayer(0);LayerMasks.add();
   const c=context(A().mask);c.fillStyle='#000';c.fillRect(14,18,29,41);
   A().locked=true;A().maskDensity=.48;P.layers[1].opacity=.6;P.layers[1].closed=false;render();
   for(const asyncMode of ['worker','disabled','blocked']){
     const w=window.Worker;
     try{
       if(asyncMode==='disabled')window.Worker=undefined;
       if(asyncMode==='blocked')window.Worker=class BlockedWorker {
         constructor(){queueMicrotask(()=>this.onerror?.({preventDefault(){},message:'Worker blocked in test'}))}
         postMessage(){throw Error('Not running')}
         terminate(){}
       };
       const blob=await Photoshop.write(P),d=await Photoshop.read(new File([blob],'Preview.psd'));
       const result={size:blob.size,names:d.layers.map(l=>l.name),active:d.active,bg:d.background,notes:d.warnings,
         props:d.layers.map(l=>[!!l.folder,l.depth,l.opacity,l.blend,l.locked,l.maskDensity,!!l.mask])};
       if(asyncMode==='worker')window.testRead=result;
       else if(JSON.stringify(result)!==JSON.stringify(window.testRead))throw Error('Worker differs');
     }finally{window.Worker=w}
   }
   return window.testRead
 });
 console.log(JSON.stringify(r));
 assert.equal(r.bg,'#ffffff');assert.equal(r.active,0);assert.equal(r.names.length,2);assert.equal(r.names[0],'Sky 海');
 assert(r.props[0][6]&&r.props[1][6]&&r.props[0][4]);assert.equal(r.props[1][3],'pass-through');
 await save(p,()=>p.evaluate(()=>saveFile('psd')),'psd-smoke.psd')
});
