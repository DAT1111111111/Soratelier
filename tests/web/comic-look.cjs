const {run,snap,stroke,blank,model,obj,scene,point,pixel,near,bar,grip,assert,slide,save,go,file,fs}=require('./art-kit.cjs');
run(async (p,b)=>{
 p.setDefaultTimeout(35000);
 const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),ev=f=>p.evaluate(f);
 const option=async name=>p.locator('#popover .item').filter({hasText:name}).click();
 const output=async(name,f)=>{await click('export');return save(p,()=>option(name),f)};
 await click('navFile');await option('Open comic study');
 await p.waitForFunction(()=>P.name==='Air Mail'&&!busy);
 await p.waitForFunction(()=>savedLabel==='Autosaved'&&$('notify').hidden);
 const sig=async q=>q.evaluate(()=>{
   flushPaint();const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
   return {name:P.name,width:P.width,height:P.height,art:crc(surface),active:P.active,
     stack:P.layers.map(l=>[l.name,l.drawing?.kind??'paint',l.drawing?.items.length||0,crc(l.canvas)])}
 });
 const origin=await sig(p);assert.equal(origin.active,4);assert.equal(origin.stack.length,8);assert.equal(origin.stack[4][2],3);
 assert.equal(origin.stack.filter(l=>l[1]==='vector').length,3);
 assert.equal(origin.stack.filter(l=>l[1]==='text').length,3);
 await snap(p,'comic-preview');
 await save(p,()=>key('Control+s'),'Air Mail.sora');
 await output('Photoshop (.psd)','Air Mail.psd');await output('PNG image','Air Mail.png');
 const sizes=['sora','psd','png'].map(ext=>fs.statSync(file('Air Mail.'+ext)).size);for(const n of sizes)assert.ok(n>100000);
 await p.locator('#stack .layer[data-index="2"] .lname').click();await click('editDrawing');
 await output('Current layer SVG','Flight.svg');
 assert.equal(await ev(()=>P.film.frames.length),9);assert.equal(await ev(()=>P.perspective.visible||P.perspective.snap),false);
 await key('t');await point(p,1168/1800,777/1200);assert.equal(await p.inputValue('#words'),'For me?');
 await p.fill('#words','For you!');await click('accept');assert.notEqual((await sig(p)).art,origin.art);
 await key('Control+z');assert.equal((await sig(p)).art,origin.art);
 console.log('Air Mail generated, edited and exported',sizes,origin.stack.map(l=>l[2]));
 for(const ext of ['sora','psd']){
   const q=await b.newPage();try{
     await go(q);await q.evaluate(()=>{dirty=false;P.name='Empty'});await q.setInputFiles('#openFile',file('Air Mail.'+ext));await q.waitForFunction(()=>P.name==='Air Mail'&&!busy,null,{timeout:45000});
     const copy=await sig(q);assert.equal(copy.art,origin.art);assert.equal(copy.active,origin.active);
     if(ext==='sora'){assert.deepEqual(copy,origin);assert.equal(await q.evaluate(()=>P.film.frames.length),9)}
     else{assert.deepEqual(copy.stack.map(l=>[l[0],l[3]]),origin.stack.map(l=>[l[0],l[3]]))}
   }finally{await q.close()}
 }
 console.log('Reopened both full-size examples. All eight layer images and the page matched exactly.')
},{width:1700,height:1080});
