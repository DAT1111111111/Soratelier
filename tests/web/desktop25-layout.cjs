const {run,assert,snap}=require('./kit.cjs');
run(async p=>{
 const shot=n=>snap(p,'./'+n),wait=q=>p.waitForFunction(q,null,{timeout:30000});
 const overflow=async()=>await p.evaluate(()=>{
  const ids=['nav','headBtns','colorPanel','celStrip','stack','timeline','opts','inspector','tools','viewbar','layerPanel','stage','refWindow','celExport','popover','celReadout'];
  const rc=el=>el.getBoundingClientRect();
  return ids.map(id=>$(id)).filter(el=>el&&el.offsetWidth).flatMap(el=>{
   const b=rc(el),name=el.id;
   return b.x<-.1||b.right>innerWidth+.1||b.top<-.1||b.bottom>innerHeight+.1||(!['tools','celStrip','stack'].includes(name)&&el.scrollWidth-el.clientWidth>2)?[[name,...[b.x,b.y,b.width,b.height,el.scrollWidth].map(Math.round)]]:[]
  })
 });
 const size=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(175)};
 await shot('desk-start');
 await p.click('#myPaintings');await wait(()=>!!$('samplePond'));await shot('desk-empty');
 await p.click('#samplePond');await wait(()=>P?.motion?.fps&&$('cell-29')&&document.title.includes('Pond'));
 await p.evaluate(()=>Gallery.autosave(true));await shot('desk-pond');
 console.log('Pond',await p.evaluate(()=>[P.name,P.layers.length,Frames.order().total,zoom,document.querySelectorAll('.celThumb').length]));
 await p.click('#celTools');await shot('desk-options');await p.keyboard.press('Escape');
 await p.keyboard.press('F9');await wait(()=>$('replay').open);await p.click('#celPlay');await shot('desk-preview');
 await p.click('#closeReplay');
 await p.keyboard.press('Control+r');await wait(()=>!!$('refOpen'));await shot('desk-refmenu');await p.locator('#popover button').filter({hasText:/canvas/i}).first().click();
 await wait(()=>!!Reference.image);await shot('desk-ref');
 await p.click('#manageColors');await p.click('#paletteRef');await p.waitForTimeout(200);
 for(const [w,h] of [[1920,1080],[1366,768],[1280,720],[1152,648],[1080,700],[1024,600],[980,620],[900,602],[800,600],[600,420],[380,660]]){
  await size(w,h);
  const issues=await overflow();if(issues.length)console.log('layout',w,h,issues);
  if([1366,1024,900,800,380].includes(w))await shot('desk-ref-'+w)
 }
 await size(1440,900);await p.click('#refClose');await p.click('#myPaintings');await wait(()=>!!$('samplePond'));await shot('desk-cards');
 await p.keyboard.press('Escape');await p.click('#tool-brush');await p.waitForTimeout(120);await shot('desk-brush');
 console.log(await p.evaluate(()=>[P.name,Frames.entries().length,Gallery.key]));
})
