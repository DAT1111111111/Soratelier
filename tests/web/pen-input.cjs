const {run,blank,assert}=require('./art-kit.cjs');
run(async p=>{
 await blank(p,858,600);
 const result=await p.evaluate(()=>{
   const box=stage.getBoundingClientRect(),capture=stage.setPointerCapture;stage.setPointerCapture=()=>{};
   const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
   const events=(t,button=0)=>({button,preventDefault(){},pointerType:'pen',pointerId:222,target:surface,
     clientX:box.left+offsetX+zoom*(120+t*4.1),clientY:box.top+offsetY+zoom*(248+92*Math.sin(t*.077)),
     pressure:.42-.38*Math.cos(t*.138),timeStamp:1000+t*2});
   const runs=[];
   try{
    for(const kind of ['vector','brush']){
     let reference=null;
     for(const batch of [1,8,17,36]){
       ArtTools.create('Tablet',{kind:'vector',items:[]});ArtTools.mode('pencil');setTool(kind);
       startPointer(events(0));
       for(let i=1;i<=120;i+=batch){
         const samples=[];for(let j=i;j<i+batch&&j<=120;j++)samples.push(events(j));
         updatePointer({...samples.at(-1),getCoalescedEvents:()=>samples})
       }
       stopGesture(false,{...events(121),pressure:0});flushPaint();
       const d=A().drawing,o=d.items[0],bytes=crc(A().canvas);
       if(bytes!==crc(ArtData.render(d)))throw Error('Incremental drawing changed the result');
       if(reference==null)reference=bytes;else if(bytes!==reference)throw Error('Coalesced pen samples were lost');
       const ws=o.nodes.map(n=>n.p);
       if(Math.max(...ws)-Math.min(...ws)<.56)throw Error('Stylus pressure was lost');
       startPointer(events(3,5));stopGesture(false,events(3,5));
       if(A().drawing.items.length)throw Error('Flipped pen did not erase the stroke');
       travel(true);if(crc(A().canvas)!==bytes)throw Error('Eraser undo failed');
       startPointer(events(0));updatePointer(events(12));stopGesture(true);
       if(gesture||crc(A().canvas)!==bytes||A().drawing.items.length!==1)throw Error('Cancel committed a preview');
       runs.push([kind,batch,bytes,ws.length])
     }
    }
    setTool('vector');ArtTools.mode('pencil');ArtTools.state.pressure=false;
    startPointer(events(0));for(let k=1;k<44;k++)updatePointer(events(k));stopGesture(false,events(44));
    if(!A().drawing.items.at(-1).nodes.every(p=>p.p===1))throw Error('Pressure off ignored');
    const G=Geometry,base={...ArtTools.path([G.node(60,120,.5),G.node(210,120,2)],false),width:40};
    for(const cap of ['round','butt','square']){
      const o={...base,cap},c=ArtData.render({kind:'vector',items:[o]}),valid=p=>context(c).getImageData(...p,1,1).data[3]>125;
      const checks=[[[55,120],cap!=='butt'],[[200,153],true],[[67,138],false],[[247,155],cap==='square']];
      for(const [p,want] of checks){
        if(valid(p)!==want||ArtData.hit(o,{x:p[0],y:p[1]},0)!==want)throw Error(cap+' pressure hit test '+p)
      }
    }
    return runs
   }finally{stage.setPointerCapture=capture}
 });
 assert.equal(result.length,8);console.log('Pressure, 4 event batch sizes, pen flip, cancel, caps, hit tests and undo',JSON.stringify(result));
});
