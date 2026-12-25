'use strict';
const {launch,go,assert}=require('./kit.cjs');
(async()=>{
 const browser=await launch();
 try{
  for(const mode of ['blocked','unavailable','normal']){
    const page=await browser.newPage();
    await page.addInitScript(mode=>{
       if(mode==='unavailable')window.Worker=undefined;
       if(mode==='blocked')window.Worker=class{
         constructor(){setTimeout(()=>this.onerror?.({preventDefault(){},message:'disabled for test'}),5)}
         postMessage(){throw Error('A blocked worker must receive no data.')}
         terminate(){}
       }
    },mode);
    await go(page);
    const results=await page.evaluate(async()=>{
      const W=623,H=414,L=7;
      const layers=[];
      for(let i=0;i<L;i++){
        const c=canvas(W,H),g=context(c);g.fillStyle=['#3a81ae85','#ff90348e','#1eea6673'][i%3];g.fillRect(i+9,i*3,W-11,H*.95);
        layers.push(layer('Layer '+i,c))
      }
      const doc={width:W,height:H,active:1,name:'Snapshot',background:null,layers};
      const sum=c=>IPV.crc(context(c).getImageData(0,0,W,H).data);
      const expected=layers.map(l=>sum(l.canvas));
      const job=StudioFiles.encode(doc,true);
      for(const l of layers){context(l.canvas).clearRect(0,0,W,H);StudioFiles.invalidate(l.canvas)}
      const got=await StudioFiles.decode(await job);
      const next=await StudioFiles.decode(await StudioFiles.encode(doc,true));
      return {expected,got:got.layers.map(l=>sum(l.canvas)),changed:next.layers.map(l=>sum(l.canvas)),blank:sum(canvas(W,H))}
    });
    assert.deepEqual(results.got,results.expected);assert(results.changed.every(x=>x===results.blank));
    console.log(mode,'snapshot protected');await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
