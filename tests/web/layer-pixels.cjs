'use strict';
const {run,assert,slide,stroke}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(20000);
 const ev=(fn,a)=>p.evaluate(fn,a),click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k);
 const chart=await ev(()=>{
   const W=1090,H=925;
   const solid=color=>{const c=canvas(W,H),g=context(c);g.fillStyle=color;g.fillRect(0,0,W,H);return c};
   const point=(c,x=1,y=1)=>Array.from(context(c).getImageData(x,y,1,1).data);
   const base=layer('back',solid('#4090dc')),leaf=layer('green',solid('#20e020')),cl=layer('top',solid('#f00')),a=LayerStack.folder('Near'),b=LayerStack.folder('Far');
   leaf.depth=2;a.depth=1;cl.depth=2;cl.clip=true;
   const project={width:W,height:H,layers:[base,leaf,cl,a,b],background:null,active:1,name:'chart'};
   const comp=()=>compositeProject(project);
   const out={};
   leaf.mask=solid('#fff');const m=context(leaf.mask);m.fillStyle='#000';m.fillRect(0,530,W,100);
   cl.mask=solid('#000');const mc=context(cl.mask);mc.fillStyle='#fff';mc.fillRect(100,0,340,H);
   const c=comp();out.green=point(c);out.red=point(c,120,522);out.blue=point(c,120,533);
   cl.blend='multiply';out.multiply=point(comp(),113,710);
   cl.visible=false;leaf.blend='multiply';out.pass=point(comp());
   b.blend='source-over';out.isolated=point(comp());
   b.blend='pass-through';b.mask=solid('#808080');b.opacity=.5;a.opacity=.5;
   out.weakened=point(comp());
   leaf.blend='source-over';base.visible=false;b.maskDensity=.5;
   out.alpha=point(comp());
   a.opacity=1;b.opacity=1;b.maskDisabled=true;leaf.maskDensity=.75;
   out.quarter=point(comp(),275,530);
   base.visible=true;cl.visible=true;b.maskDisabled=false;b.opacity=.85;b.maskDensity=.64;cl.opacity=.65;
   const old=comp(),box={x:86,y:430,w:624,h:307};
   m.fillStyle='#797979';m.fillRect(box.x,box.y,box.w,box.h);
   compositeProject(project,old,box);
   const crc=c=>IPV.crc(context(c).getImageData(0,0,W,H).data);
   out.patch=[crc(old),crc(comp())];
   const list=[{...leaf,depth:24,mask:null,opacity:1}];
   for(let i=23;i>=0;i--)list.push({...LayerStack.folder('F'+i),depth:i});
   out.deep=point(compositeProject({...project,layers:list}));
   try{LayerStack.tree({...project,layers:[{...leaf,depth:1}]});out.rejected=false}catch{out.rejected=true}
   return out
 });
 console.log('Blend checks',JSON.stringify(chart));
 const near=(given,want)=>assert(given.every((n,i)=>Math.abs(n-want[i])<=2),given+' vs '+want);
 near(chart.green,[32,224,32,255]);near(chart.red,[255,0,0,255]);near(chart.blue,[64,144,220,255]);
 near(chart.multiply,[32,0,0,255]);near(chart.pass,[8,126,28,255]);near(chart.isolated,chart.green);
 near(chart.weakened,[57,142,196,255]);assert(Math.abs(chart.alpha[3]-48)<=1);assert.equal(chart.quarter[3],64);
 assert.equal(chart.patch[0],chart.patch[1]);near(chart.deep,chart.green);assert(chart.rejected);
 await ev(()=>{
   const width=460,height=330,c=canvas(width,height),g=context(c);
   g.fillStyle='#1282b2';g.fillRect(0,0,width,height);
   const l=layer('Ink',c);l.alphaLock=true;
   useProject({name:'Non-destructive',layers:[l],width,height,active:0,background:null},false);
   LayerMasks.add();brushes.pen.size=65;brushes.pen.hardness=1;brushes.erase.size=55;
   options()
 });
 const check=()=>ev(()=>{
   flushPaint();const c=A().mask;
   const read=c=>context(c).getImageData(0,0,c.width,c.height).data;
   const d=read(c);
   for(let i=0;i<d.length;i+=4)if(d[i]!==d[i+1]||d[i]!==d[i+2]||d[i+3]!==255)throw Error('Mask lost opaque grayscale at '+i/4);
   return [IPV.crc(d),IPV.crc(read(surface)),IPV.crc(read(A().canvas)),IPV.crc(read(compositeProject(P))),LayerStack.isMask()]
 });
 const first=await check();
 const changed=async(label,fn)=>{
   const before=await check();await fn();const after=await check();
   assert.notEqual(after[0],before[0],label+' should edit mask');
   assert.equal(after[2],first[2],label+' changed original paint');
   assert.equal(after[1],after[3],label+' stale surface');assert(after[4]);
   await key('Control+z');assert.deepEqual(await check(),before,'Undo '+label);
   await key('Control+y');assert.deepEqual(await check(),after,'Redo '+label);
   console.log('Mask '+label+' / undo / redo OK')
 };
 const paint=(tool,path)=>async()=>{await ev(t=>setTool(t),tool);await stroke(p,path,8)};
 await changed('brush',paint('brush',[[.27,.28],[.27,.68]]));
 const afterInk=await check();await click('maskSolo');
 assert(await p.isVisible('#maskBack'));assert.deepEqual(await check(),afterInk);
 assert(await ev(()=>LayerMasks.shown===A().mask&&$('paper').contains(A().mask)));
 await slide(p,'maskInk',105);await key('i');await stroke(p,[[.27,.45]]);assert.equal(await p.inputValue('#maskInk'),'0');
 await click('maskBack');assert(!await p.isVisible('#maskBack'));
 await p.locator('#maskThumb0').click({modifiers:['Alt']});
 assert(await p.isVisible('#maskBack'));
 await changed('eraser',paint('eraser',[[.54,.3],[.62,.73]]));
 await changed('gray fill',async()=>{await slide(p,'maskInk',145);await paint('bucket',[[.12,.31]])()});
 await changed('blur',paint('blur',[[.16,.54],[.37,.54]]));
 await changed('smudge',paint('smudge',[[.3,.43],[.55,.46]]));
 await changed('liquify',paint('liquify',[[.6,.5],[.73,.39]]));
 await changed('filter',async()=>{
   await key('f');await click('filter-invert');await p.waitForFunction(()=>Workshop.current?.kind==='filters'&&!$('previewApply').disabled);
   await click('previewApply')
 });
 await changed('transform',async()=>{await key('d');await key('Shift+ArrowRight');await click('previewApply')});
 await changed('move',paint('move',[[.62,.62],[.68,.68]]));
 assert(await p.isVisible('#maskBack'));await click('maskSolo');
 assert(!await p.isVisible('#maskBack'));assert(await ev(()=>!$('paper').contains(A().mask)));
 await changed('gradient',paint('gradient',[[.1,.38],[.8,.38]]));
 await key('a');await stroke(p,[[.21,.27],[.74,.19],[.68,.78],[.36,.72],[.21,.27]]);
 const outside=()=>ev(()=>[...context(A().mask).getImageData(34,160,1,1).data]);
 const before=await outside();
 await changed('lasso paint',async()=>{await click('maskWhite');await paint('brush',[[.01,.49],[.88,.49]])()});
 assert.deepEqual(await outside(),before);
 await key('Control+d');await changed('clear',async()=>await key('Delete'));
 await click('maskDone');
 assert.deepEqual(await ev(()=>[A().alphaLock,LayerStack.isMask()]),[true,false]);
});
