const {run,click,label,assert,sig,shot,ready,out}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id);
 const back=()=>p.evaluate(()=>SoraMobile.back());
 const go=async(id,name)=>{
  assert(await p.evaluate(()=>!P&&Gallery.visible()));await tap('sample'+id);
  await p.waitForFunction(()=>!!P&&!busy&&!Gallery.opening||dialog.open,undefined,{timeout:105000});
  assert.equal(await p.evaluate(()=>P?.name),name);
  const a=await sig(p);console.log(a.name,a.w,a.h,a.layers.length,a.record,a.art);
  await shot(p,'sample-'+id);return a
 };
 let n=0;
 for (const [id,name] of [['Plane','Air Mail'],['Cape','Cape Solace'],['Bloom','Midnight Bloom']]){
  const a=await go(id,name);assert(a.layers.length>=3);assert(a.record>=2);
  await back();await p.waitForFunction(n=>!P&&document.querySelectorAll('.projectItem').length===n,++n);
  await p.reload();await ready(p);
  await p.waitForSelector('.projectItem');await p.locator('.projectItem .coverCard').first().tap();
  await p.waitForFunction(()=>!!P&&!busy);
  const b=await sig(p);assert.equal(a.art,b.art);assert.equal(a.record,b.record);assert.deepEqual(a.layers,b.layers);
  if(id==='Bloom'){
   await tap('dockCreate');await label(p,'Timelapse');
   const save=p.waitForEvent('download',{timeout:105000});await tap('filmExport');const file=await save;
   assert.match(file.suggestedFilename(),/\.webm$/);await file.saveAs(out('study.webm'));await tap('closeReplay')
  }
  await back();await p.waitForFunction(()=>!P&&Gallery.visible());
  await p.reload();await ready(p)
 }
 assert.equal((await p.evaluate(()=>Gallery.cards().then(c=>c.length))),3);
 await shot(p,'sample-gallery')
});
