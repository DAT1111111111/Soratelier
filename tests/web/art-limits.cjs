const {run,blank,assert,slide,stroke,point,grip}=require('./art-kit.cjs');
run(async p=>{
 await blank(p,640,512);
 const result=await p.evaluate(()=>{
  const G=Geometry,T=ArtTools;
  const bad=[],check=(s,fn)=>{let fail=false;try{fn()}catch{fail=true}if(!fail)bad.push(s)};
  const path=T.path(G.nodesFor('line',{x:10,y:10},{x:180,y:330}),false);
  const text={...Lettering.initial({x:60,y:60},'speech'),text:'A\nB'};
  const d=items=>({kind:'vector',items});
  for(const [key,value] of [['matrix',[0,1,0,1,1,0]],['matrix',[Infinity,0,0,1,1,1]],['nodes',[]],['opacity',1.01],['width',-1],['stroke','url(surface)'],['fill','rgba(0,0,0,1)'],['cap','curve'],['type','image']])check(key,()=>ArtData.validate(d([{...path,[key]:value}])));
  for(const [key,value] of [['text',' '],['face','"><foreignObject>'],['wrap',-3],['size',5000],['tracking',Infinity],['align','end'],['text','A'.repeat(5000)],['tailX',1e8]])check(key,()=>ArtData.validate({kind:'text',items:[{...text,[key]:value}]}));
  check('limit',()=>ArtData.validate(d(new Array(4097).fill(path))));
  check('guide',()=>Perspective.normalize({...Perspective.defaults(),points:[{x:0,y:0}]}));
  check('encoding',()=>ArtData.unpack(new Uint8Array([255,128,34])));
  const panel=Comics.layout({...Comics.defaults(),style:'single'}),points=panel.items[0].points;
  check('bad frame',()=>ArtData.validate({...panel,items:[Comics.panel([points[0],points[2],points[1],points[3]])]}));
  const huge=Array.from({length:16384},(_,i)=>G.node(i/50,250+i%2));
  const t=performance.now(),reduced=G.simplify(huge,.7),ms=performance.now()-t;
  let current=d([path]);for(let i=0;i<50;i++){current=ArtData.resize(current,1.5,1.25);current=ArtData.resize(current,2/3,.8)}
  if(current.items[0].nodes!==path.nodes)throw Error('Source geometry changed');
  const letter={...text,text:'e\u0302\u0301👩‍🎨e\u0302\u0301',wrap:1};
  if(Lettering.layout(letter).lines.length!==3)throw Error('Graphemes were split');
  return {bad,reduced:reduced.length,ms,model:current.items[0].matrix}
 });assert.deepEqual(result.bad,[]);assert.ok(result.reduced>9999);
 assert.deepEqual(result.model,[1,0,0,1,0,0]);console.log('Validation, 16k-node zigzag, graphemes and 100 size changes',result);
 const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),crc=()=>p.evaluate(()=>IPV.crc(context(surface).getImageData(0,0,P.width,P.height).data));
 await key('Control+g');await key('n');await click('art-circle');await stroke(p,[[.2,.2],[.76,.74]]);
 const start=await crc();const idx=await p.evaluate(()=>P.active);assert.equal(await p.evaluate(()=>A().depth),1);
 await click('newMask');assert.equal(await p.evaluate(()=>tool),'brush');await click('maskBlack');await slide(p,'brushSize',75);
 await stroke(p,[[.48,.11],[.48,.91]]);const masked=await crc();assert.notEqual(masked,start);
 await click('maskDone');await click('editDrawing');await key('Shift+ArrowRight');const moved=await crc();assert.notEqual(moved,masked);
 await key('Control+z');assert.equal(await crc(),masked);await key('Control+z');assert.equal(await crc(),start);
 await key('Control+Shift+z');assert.equal(await crc(),masked);await key('Control+Shift+z');assert.equal(await crc(),moved);
 await p.evaluate(()=>{LayerMasks.remove(true)});assert.ok(await p.evaluate(()=>A().drawing&&!!A().mask));
 await p.evaluate(()=>{chooseLayer(P.layers.findIndex(l=>l.folder));toggleLock('locked')});await p.evaluate(i=>chooseLayer(i),idx);
 await key('n');await click('art-pencil');await stroke(p,[[.21,.24],[.8,.86]]);assert.equal(await crc(),moved);
 await key('Delete');assert.equal(await crc(),moved);await key('Control+z');
 await p.evaluate(i=>chooseLayer(i),idx);await key('n');await click('art-pencil');
 await p.evaluate(()=>{const c=A().canvas,o=ArtTools.path([{x:47,y:94,p:1},{x:520,y:403,p:1}],false);let seed=137;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let j=0;j<110;j++){
   const shape={...o,type:'path',stroke:'#dc5032',opacity:.28+rand()*.6,width:2+rand()*13,nodes:[{x:rand()*600,y:rand()*500,p:rand()+.08},{x:rand()*600,y:rand()*500,p:rand()+.08}]};
   const before=A().drawing,after={...before,items:[...before.items,shape]};
   ArtTools.commit(after,after.items.length-1);
  }
  const test=()=>{const crc=c=>IPV.crc(context(c).getImageData(0,0,P.width,P.height).data);if(crc(A().canvas)!==crc(ArtData.render(A().drawing)))throw Error('Model and cache differ after many history entries')};
  test();for(let j=0;j<15;j++)travel(true);test();for(let j=0;j<15;j++)travel(false);test()
 });
 console.log('Masks on vector layers, parent lock, composite undo/redo and 110 translucent paths with matched full renders');
});
