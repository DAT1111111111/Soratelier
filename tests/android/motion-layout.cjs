const {run,click,shot,assert,label,drag,box,sig,xy}=require('./kit.cjs');
run(async p=>{
 const errors=[],tap=id=>click(p,id);
 const size=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(175)};
 const check=async(selector,what)=>{
  const data=await p.evaluate(({selector,what})=>{
   const errors=[];
   const r=$(what).getBoundingClientRect();
   if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!r.width||!r.height)errors.push('frame '+what);
   for(const id of selector){
    const el=$(id),b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
    if(!b.width||!b.height||!el.contains(document.elementFromPoint(x,y)))errors.push('blocked '+id);
    if(b.left<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||b.top<-.5)errors.push('clipped '+id)
   }
   if(what==='paper'){
    const s=stage.getBoundingClientRect();
    if(r.left<s.left-.5||r.top<s.top-.5||r.right>s.right+.5||r.bottom>s.bottom+.5)errors.push('stage mismatch');
   }
   return [innerWidth,innerHeight,errors]
  },{selector,what});if(data[2].length)errors.push(data)
 };
 await tap('samplePond');await p.waitForFunction(()=>P?.motion&&zoom<1);
 for(const [w,h] of [[320,530],[360,740],[390,844],[420,913],[568,272],[672,300],[706,360],[915,412],[800,1030],[1024,660],[1280,800]]){
  await size(w,h);
  await check(['playTimeline','celOptions','celAdd','celTint','cell-0','dockBrush','dockCreate','zoomNum'],'paper');
  if([320,568,1024,915].includes(w))await shot(p,'25-fit-'+w);
  await p.evaluate(()=>Frames.preview());
  await check(['celPlay','celSeek','celFormat','celSize','celExport','closeReplay','filmCanvas'],'replay');
  if([320,568,1024].includes(w))await shot(p,'25-film-'+w);
  await p.evaluate(()=>SoraMobile.back());
 }
 await size(390,798);
 const original=await sig(p);
 await tap('dockCreate');await label(p,'Reference image');await tap('refSnapshot');
 const r=await box(p,'#refFrame'),client=await p.context().newCDPSession(p);
 const touch=(type,pts)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({...xy(r,x,y),radiusX:2,radiusY:2,id:i+4,force:.7}))});
 const width=async()=>(await box(p,'#refFrame canvas')).width;
 const before=await width();
 await touch('touchStart',[[.4,.5],[.6,.5]]);
 for(let i=1;i<=6;i++)await touch('touchMove',[[.4-.04*i,.5],[.6+.04*i,.5]]);
 await touch('touchEnd',[]);await client.detach();assert((await width())>2*before);
 await tap('refFit');assert(Math.abs((await width())-before)<1);
 const grip=await box(p,'#refGrip');
 await drag(p,[[.5,.5],[2.4,2.9]],6,'#refGrip');assert((await box(p,'#refGrip')).x>grip.x+25);
 await size(568,272);await check(['refMin','refClose','refFit','refGrip'],'refWindow');await shot(p,'25-small-ref');
 await size(390,798);await tap('refClose');assert.equal((await sig(p)).art,original.art);
 console.log('Layout issues',JSON.stringify(errors));assert.deepEqual(errors,[])
});
