const {run,snap,blank,assert}=require('./art-kit.cjs');
run(async p=>{
 await blank(p,800,600);
 await p.evaluate(()=>{
  ArtTools.create('Page',Comics.layout(Comics.defaults()),'panels',0);
  ArtTools.create('Balloon',{kind:'text',items:[{...Lettering.initial({x:400,y:300},'speech'),text:'The last stop'}]},'text',0);
  ArtTools.create('Ink',{kind:'vector',items:[ArtTools.path(Geometry.nodesFor('circle',{x:185,y:160},{x:640,y:460}),true),ArtTools.path(Geometry.nodesFor('line',{x:200,y:525},{x:640,y:525}),false)]},'vector',0);
  window.inspectUI=(i,mode)=>{
    chooseLayer(i);ArtTools.edit();if(mode)ArtTools.mode(mode);
    if(mode==='nodes'||mode==='corners'){ArtTools.select(0,1);ArtTools.refresh()}
    const delta=id=>Math.max(0,$(id).scrollWidth-$(id).clientWidth),rect=id=>$(id).getBoundingClientRect();
    const over=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    const header=document.querySelector('header');
    const result={head:Math.max(0,Math.ceil(rect('headBtns').right-innerWidth)),nav:Math.max(0,Math.ceil(rect('nav').right-rect('headBtns').left)),
      rail:Math.max(0,$('tools').scrollHeight-$('tools').clientHeight),opts:delta('opts'),actions:delta('artActions'),zoomBar:over(rect('viewbar'),rect('artActions')),
      actionCover:Math.round(over(rect('artActions'),rect('paper'))/Math.max(1,rect('artActions').width)),optionsCover:Math.round(over(rect('opts'),rect('paper'))/Math.max(1,rect('opts').width)),
      side:innerWidth>850?Math.max(0,delta('layerPanel')):0,duplicates:[...document.querySelectorAll('[id]')].filter(v=>v.id&&v!==$(v.id)).length};
    if(innerHeight<650)delete result.rail;
    return Object.fromEntries(Object.entries(result).filter(([k,n])=>n>1||n===1&&k==='duplicates'))
  }
 });
 const bad=[];
 const sizes=[[1920,1080],[1440,900],[1366,768],[1280,720],[1152,700],[1100,690],[1024,768],[960,645],[900,680],[852,660],[820,920],[680,740],[540,680],[432,844],[390,844],[360,740],[320,690]];
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{fit();r()})));
  for(const [i,m] of [[3,'select'],[3,'nodes'],[1,'select'],[1,'corners'],[2,'']]){
   const report=await p.evaluate(([i,m])=>inspectUI(i,m),[i,m]);
   if(Object.keys(report).length)bad.push([width,height,i,m,report]);
   if([1366,1024,390].includes(width)&&m==='select')await snap(p,'author-'+width+'-'+i)
  }
  if([1024,390,320].includes(width)){
   for(const id of ['addPanels','addBalloon']){
    await p.evaluate(id=>{setTool(id==='addPanels'?'panels':'text');$(id).click()},id);
    if(await p.evaluate(()=>dialog.scrollWidth>dialog.clientWidth+2))bad.push([width,height,id,'dialog width']);
    if(width===390)await snap(p,'author-'+width+'-'+id);
    await p.click('#cancel')
   }
  }
 }
 console.log('Checked',sizes.length,'viewport sizes, five editor states each. Issues',bad.length);
 for(const item of bad)console.log(JSON.stringify(item));
 assert.equal(bad.length,0)
});
