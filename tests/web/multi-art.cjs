const {run,stroke,blank,model,obj,scene,point,near,grip,assert,slide}=require('./art-kit.cjs');
run(async p=>{
 const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),ids=()=>p.evaluate(()=>ArtTools.selected()),items=async()=>(await model(p)).items;
 await blank(p);await key('n');await click('art-rect');await click('vStyle');await click('vHasFill');await click('closeArtStyle');
 for(const x of [.1,.34,.58,.82])await stroke(p,[[x,.33],[x+.12,.47]]);
 const start=await items();assert.equal(start.length,4);await click('art-select');
 await stroke(p,[[.05,.21],[.52,.53]]);assert.deepEqual(await ids(),[0,1]);
 await stroke(p,[[.16,.4],[.2,.49]]);const moved=await items();
 for(const i of [0,1]){near(moved[i].matrix[4],32,1);near(moved[i].matrix[5],54,1);assert.deepEqual(start[i].nodes,moved[i].nodes)}
 assert.deepEqual(moved.slice(2),start.slice(2));assert.deepEqual(await ids(),[0,1]);
 await key('Control+z');assert.deepEqual(await items(),start);await key('Control+Shift+z');assert.deepEqual(await items(),moved);
 await point(p,.2,.49);await p.keyboard.down('Shift');await point(p,.64,.4);await p.keyboard.up('Shift');
 assert.deepEqual(await ids(),[0,2]);await grip(p,'#artGuides rect:last-of-type',32,22);
 const large=await items();assert.ok(large[0].matrix[0]>1.04);near(large[2].matrix[0],large[0].matrix[0],.00001);
 for(const i of [1,3])assert.deepEqual(large[i],moved[i]);
 await click('cloneArt');assert.deepEqual(await ids(),[4,5]);assert.equal((await items()).length,6);
 await key('Shift+ArrowDown');const offset=await items();assert.ok(offset[4].matrix[5]>large[0].matrix[5]+18);
 await key('Delete');assert.deepEqual(await items(),large);
 await key('Control+z');assert.deepEqual(await items(),offset);
 await key('Escape');await stroke(p,[[.04,.2],[.97,.78]]);assert.equal((await ids()).length,6);
 await click('deleteArt');assert.deepEqual(await items(),[]);await key('Control+z');assert.equal((await items()).length,6);
 console.log('Box select, Shift-toggle, subset move, resize, duplicate and delete with undo');
 await key('c');await click('addPanels');await click('accept');await p.keyboard.down('Shift');await point(p,.7,.76);await p.keyboard.up('Shift');
 assert.deepEqual(await ids(),[0,3]);const frames=await items();await key('ArrowLeft');const next=await items();
 for(const i of [0,1,2,3])near(next[i].points[0].x,frames[i].points[0].x-([0,3].includes(i)?1:0));
 await key('Escape');assert.deepEqual(await ids(),[]);
 console.log('Disjoint panel selection, subset nudge and deselect');
});
