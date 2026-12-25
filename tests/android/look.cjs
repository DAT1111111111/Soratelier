const {run,shot,click,label,assert,drag,sig}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id);
 const save=n=>shot(p,n);
 await save('home');
 await tap('new-Portrait');await p.waitForFunction(()=>zoom<1);await save('paint0');
 const a=await sig(p);await drag(p,[[.20,.3],[.63,.32],[.41,.72]]);await save('paint1');const b=await sig(p);
 console.log('stroke',a.art,b.art,b.undo,b.record);assert.notEqual(a.art,b.art);
 await tap('dockTools');await save('tools');
 await tap('pick-brush');await tap('dockColor');await save('colors');
 await p.locator('#colorPanel .mobileClose').tap();
 await tap('dockLayers');await save('layers');
 await p.locator('#layerPanel .mobileClose').tap();
 await tap('dockCreate');await save('create');
 await label(p,'New vector layer');await save('vector');
 await tap('galleryBack');await p.waitForSelector('.projectItem');await save('gallery');
 await tap('samplePlane');await p.waitForFunction(()=>!Gallery.visible()&&P.name==='Air Mail');await save('comic')
});
