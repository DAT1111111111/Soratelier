const {run,click,shot,assert}=require('./kit.cjs');
run(async p=>{
 const issue=[];
 const check=async key=>{
  let data=await p.evaluate(key=>{
   const r0=document.documentElement, unseen=[];
   const rect=k=>{const r=document.querySelector(k)?.getBoundingClientRect();return r?[r.left,r.top,r.width,r.height].map(Math.round).join('/'):'-'};
   const inside=k=>{
    const b=document.querySelector(k);if(!b||!b.getClientRects().length){unseen.push(k+' hidden');return}
    const {x,y,width:w,height:h}=b.getBoundingClientRect();
    if(!b.contains(document.elementFromPoint(x+w/2,y+h/2)))unseen.push(k+' blocked '+rect(k));
   };
   if(key==='home'){['#pickFile','#newPainting','#homeSettings'].forEach(inside)}
   if(key==='paint'){
    const q=$('paper').getBoundingClientRect(),s=stage.getBoundingClientRect();
    if(q.x<s.x-1||q.right>s.right+1||q.y<s.y-1||q.bottom>s.bottom+1)unseen.push('initial painting extends past viewport');
    ['#galleryBack','#mobileMenu','#undo','#redo','#export','#title','#dockBrush','#dockCreate','#dockTools','#zoomNum','#presetName','#tune'].forEach(inside);
    if(Phone.wide())['#layerPanel','#colorPanel'].forEach(inside);
    else ['#dockLayers','#dockColor'].forEach(inside);
   }
   if(key==='tools'){inside('#pick-brush');inside('#pick-text')}
   if(r0.scrollWidth>innerWidth+2||r0.scrollHeight>innerHeight+2)unseen.push('page scroll');
   return {view:[innerWidth,innerHeight],stage:rect('#stage'),paper:rect('#paper'),unseen}
  },key);
  if(data.unseen.length>0)issue.push([key,data.view.join('x'),...data.unseen]);
  if(key==='paint')console.log('canvas',data.view.join('x'),data.stage,data.paper)
 };
 const sizes=[[320,530],[360,640],[412,857],[430,880],[568,272],[672,300],[778,337],[915,414],[800,1030],[1024,660],[1280,800]];
 const change=async([width,height])=>{await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))};
 for(const dim of sizes){await change(dim);await check('home');if([320,568,1024].includes(dim[0]))await shot(p,'home-'+dim[0])}
 await click(p,'new-Landscape');await p.waitForFunction(()=>!!P&&zoom<1);
 for(const dim of sizes){
  const w=dim[0];await change(dim);await check('paint');await shot(p,'screen-'+w);
  await p.evaluate(()=>$('dockTools').click());await check('tools');
  if([320,568,672,778,1024].includes(w))await shot(p,'tools-'+w);
  await p.evaluate(()=>{closePop();$('dockBrush').click()});
  if([320,672,778,1024].includes(w))await shot(p,'library-'+w);
  await p.evaluate(()=>closePop());
  if([320,672,778,915].includes(w)){
   for (const id of ['dockLayers','dockColor','export']) {
    await p.evaluate(id=>$(id).click(),id);await shot(p,id+w);await p.evaluate(()=>{closeSide();closePop()})
   }
  }
 }
 console.log('issues',issue);assert.deepEqual(issue,[]);
});
