const {run,assert,stroke}=require('./kit.cjs');
run(async p=>{
 const q=s=>p.evaluate(s),key=k=>p.keyboard.press(k),click=s=>p.click('#'+s);
 await q("useProject({name:'Glass',width:460,height:330,background:null,active:0,layers:[layer('Ink',canvas(460,330))]},true)");
 await q("brushes.pen.opacity=.4;brushes.pen.size=70;setColor('#454ac8');setTool('brush')");
 await stroke(p,[[.16,.37],[.8,.67]]);await click('newLayer');await q("setColor('#f4898a')");await stroke(p,[[.35,.66],[.48,.17]]);
 const crc=()=>q("IPV.crc(context(compositeProject(P)).getImageData(0,0,P.width,P.height).data)");
 const v=await crc();await key('s');await click('copyVisible');assert.equal(await crc(),v);
 assert.deepEqual(await q("P.layers.map(l=>l.visible)"),[false,false,true]);
 await key('Control+z');assert.equal(await crc(),v);assert.deepEqual(await q("P.layers.map(l=>l.visible)"),[true,true]);
 const n=await q('P.film.frames.length');
 await q("P.ruler=Rulers.normal({mode:'radial',count:12});drawRuler();markChanged()");
 assert.equal(await q('P.film.frames.length'),n);
 await key('p');assert.equal(await q("document.querySelector('#filmCanvas').classList.contains('checkbg')"),true);
 let downloads=0;p.on('download',()=>downloads++);
 await q("document.querySelector('#filmExport').click();document.querySelector('#abortExport').click()");
 await p.waitForFunction(()=>!busy);assert.equal(downloads,0);assert.equal(await crc(),v);
 await key('Escape');await key('Escape');
 await q("P.ruler=Rulers.normal(null);setTool('brush');drawRuler();");
 await stroke(p,[[.18,.51],[.31,.13]]);assert.ok(await q('P.film.frames.length')>n);
 const list=await q("P.film.frames.map(f=>IPV.crc(P.film.reader().seek(P.film.frames.indexOf(f)).data))");
 const restored=await q("(async()=>{const p=await StudioFiles.decode(await StudioFiles.encode(P));return p.film.frames.map((f,i)=>IPV.crc(p.film.reader().seek(i).data))})()");
 assert.deepEqual(list,restored);console.log('Transparent visible copy and undo, ruler-only edits, canceled export, continued recording, exact frame hashes passed')
});
