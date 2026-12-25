const {run,click,label,drag,sig,assert,shot}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id);
 const home=n=>p.waitForFunction(n=>Gallery.visible()&&document.querySelectorAll('.projectItem').length===n,n);
 const load=()=>p.waitForFunction(()=>!!P&&!Gallery.visible()&&!!Gallery.key&&zoom<1&&!busy);
 const meta=()=>p.evaluate(async()=>(await Gallery.cards()).map(({name,id,layers,width,height})=>[name,id,layers,width,height]));
 const custom=async name=>{
  await tap('newPainting');await p.fill('#newName',name);
  await p.fill('#newW','620');await p.fill('#newH','820');await tap('accept');await load()
 };
 const name='Mây · 小鳥 <b> & 🙂';
 await custom(name);
 await drag(p,[[.2,.4],[.8,.56]]);
 const original=await sig(p);assert.equal(original.name,name);
 await tap('galleryBack');await home(1);
 assert(await p.evaluate(()=>!P && !engine && !wetEngine && !undoList.length && surface.width===1));
 const [first]=await meta();assert.equal(first[0],name);assert.equal(first[3],620);
 await tap('.projectMore');await label(p,'Duplicate');await home(2);
 const [duplicate,old]=await meta();assert.deepEqual(old,first);assert.equal(duplicate[0],name+' copy');assert.notEqual(first[1],duplicate[1]);
 await tap('project-'+duplicate[1]);await load();assert.equal((await sig(p)).art,original.art);
 await tap('title');await p.fill('#nameEdit','Thử nghiệm');await tap('accept');
 await drag(p,[[.55,.11],[.6,.8]]);
 const next=await sig(p);assert.notEqual(next.art,original.art);
 await p.evaluate(()=>SoraMobile.pause());
 await p.waitForFunction(()=>savedLabel==='Autosaved');await p.reload();await home(2);
 assert.equal((await meta())[0][0],'Thử nghiệm');
 await tap('project-'+first[1]);await load();assert.equal((await sig(p)).art,original.art);
 await p.evaluate(()=>{window.savedPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='art')throw new DOMException('storage test','QuotaExceededError');return savedPut.call(this,...args)}});
 await drag(p,[[.19,.72],[.79,.74]]);
 await tap('galleryBack');await p.waitForSelector('#copyBeforeLeave');await shot(p,'save-failure');
 await tap('cancel');assert.equal(await p.evaluate(()=>Gallery.visible()),false);
 await p.evaluate(()=>IDBObjectStore.prototype.put=window.savedPut);
 await tap('galleryBack');await home(2);await p.reload();await home(2);
 await tap('project-'+duplicate[1]);await load();assert.equal((await sig(p)).art,next.art);
 await tap('galleryBack');await home(2);
 const action=()=>p.locator('#project-'+first[1]+' + .projectMore').tap();
 await action();await label(p,'Delete from gallery');await tap('cancel');assert.equal((await meta()).length,2);
 await action();await label(p,'Delete from gallery');await tap('accept');await home(1);assert.equal((await meta())[0][1],duplicate[1]);
 await p.setInputFiles('#openFile',{name:'Corrupted.sora',mimeType:'application/octet-stream',buffer:Buffer.from('garbage')});
 await p.waitForSelector('#dialog[open]');assert.match(await p.locator('#dialog').innerText(),/Could not open/i);await tap('accept');
 assert.equal((await meta()).length,1);
 await custom('One more');await tap('galleryBack');await home(2);
 console.log('gallery passed create/open, duplicate, Unicode, rename, pause, abort/retry storage failure, cancel & delete, malformed file, isolated projects')
});
