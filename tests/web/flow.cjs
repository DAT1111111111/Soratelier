const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'});
 const url=pathToFileURL(path.resolve(process.argv[2]||path.resolve(__dirname,'../Soratelier.html'))).href;
 try{
 const errors=[],network=[],p=await b.newPage({viewport:{width:1280,height:800},hasTouch:true});p.setDefaultTimeout(3500);
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>{console.log('PAGE ERROR',e);errors.push(e.message)});
 p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 const click=async id=>p.click('#'+id),run=s=>p.evaluate(s),key=k=>p.keyboard.press(k),press=async name=>p.getByRole('button',{name,exact:true}).first().click(),count=async()=>run('P.layers.length'),pt=async(x,y)=>run('[stage.getBoundingClientRect().left+offsetX+zoom*'+x+',stage.getBoundingClientRect().top+offsetY+zoom*'+y+']');
 const sample=async(x,y,c='A().canvas')=>run('Array.from(context('+c+').getImageData('+x+','+y+',1,1).data)');
 const stroke=async(x,y,u,v)=>{await p.mouse.move(...await pt(x,y));await p.mouse.down();await p.mouse.move(...await pt(u,v),{steps:7});await p.mouse.up();await p.waitForTimeout(40)};
 await p.goto(url);await p.waitForFunction(()=>window.document.querySelector('#loading').hidden,{}, {timeout:9000});
 assert.equal(await count(),10);console.log('boot');
 await click('navFile');await press('New canvas');await p.fill('#newName','Ink test');await p.fill('#newW','512');await p.fill('#newH','512');await p.check('#transparent');await click('accept');
 assert.deepEqual(await run('[P.name,P.width,P.height,P.background,P.active]'),['Ink test',512,512,null,0]);
 await click('tool-rect');await p.locator('#opts input[type=checkbox]').check();await stroke(40,50,135,155);
 assert.equal((await sample(96,98))[3],255);assert.equal((await sample(30,90))[3],0);
 await click('tool-move');await stroke(96,98,196,198);
 assert.equal((await sample(96,98))[3],0);assert.equal((await sample(196,198))[3],255);
 await click('undo');assert.equal((await sample(96,98))[3],255);await click('redo');assert.equal((await sample(196,198))[3],255);
 await click('tool-drop');await p.mouse.click(...await pt(196,198));assert.equal(await run('tool'),'move');
 await click('tool-select');await stroke(130,140,270,270);await key('Control+c');await key('Control+v');assert.equal(await count(),2);assert.equal((await sample(196,198))[3],255);
 console.log('rectangle, translate, undo, redo, pick, copy-paste');
 await click('layerMenu');await press('Rename layer');await p.fill('#nameEdit','Pasted');await click('accept');assert.equal(await run('A().name'),'Pasted');
 await click('lower');assert.equal(await run('P.active'),0);await click('higher');assert.equal(await run('P.active'),1);
 await click('duplicate');assert.equal(await count(),3);await click('delete');assert.equal(await count(),2);await click('merge');assert.equal(await count(),1);
 await key('Control+z');assert.equal(await count(),2);await key('Control+Shift+z');assert.equal(await count(),1);
 await click('newLayer');assert.equal(await count(),2);await click('tool-gradient');await stroke(1,1,450,30);assert.equal((await sample(300,100))[3],255);await key('Control+z');assert.equal((await sample(300,100))[3],0);
 console.log('layer rename, order, duplicate, remove, merge, mixed undo, gradient');
 await click('tool-text');await p.mouse.click(...await pt(256,256));await p.fill('#words','Lettering');await click('accept');assert.equal(await count(),3);assert.equal(await run('A().name'),'Lettering');
 await click('navCanvas');await press('Resize painting');await p.fill('#newW','256');await p.fill('#newH','256');await click('accept');assert.equal(await run('P.width'),256);await click('undo');assert.equal(await run('P.width'),512);
 await click('focus');await p.waitForTimeout(60);assert.equal(await run('stage.clientWidth'),1280);await key('Escape');await p.waitForTimeout(80);assert.ok(await run('stage.clientWidth')<1280);
 await click('navFile');await press('New canvas');await click('cancel');assert.equal(await count(),3);
 console.log('text, resize, undo, focus, guard');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(120);
 await click('mobileLayers');await click('newLayer');await p.locator('#colorPanel .mobileClose').click();await click('tool-brush');
 const [x,y]=await pt(180,130);await p.touchscreen.tap(x,y);assert.ok((await sample(180,130))[3]>0);
 await click('mobileLayers');assert.equal(await count(),4);await p.locator('#colorPanel .mobileClose').click();
 await click('presetName');await click('preset-ink');assert.equal(await run('preset'),'ink');
 const session=await p.context().newCDPSession(p);
 let emit=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
 const oldZoom=await run('zoom');const old=await run('undoList.length');
 await emit('touchStart',[{x:140,y:400,id:1},{x:210,y:410,id:2}]);await emit('touchMove',[{x:110,y:400,id:1},{x:270,y:420,id:2}]);await emit('touchEnd',[]);
 assert.ok((await run('zoom'))>oldZoom);assert.equal(await run('undoList.length'),old);
 console.log('touch draw, mobile layers, brush menu, pinch cancellation');
 await click('tune');
 await p.locator('#smooth').focus();await key('Home');await key('ArrowRight');
 await click('saveBrush');await p.fill('#brushName','Evening ink');await click('accept');
 assert.equal(await run('brush().smoothing'),.01);assert.equal(await run('customBrushes.length'),1);
 await p.waitForFunction(()=>document.querySelector('#status').textContent==='Autosaved',{}, {timeout:6000});
 await p.reload();await p.waitForFunction(()=>document.querySelector('#loading').hidden);
 assert.equal(await count(),4);await click('presetName');await press('Evening ink');
 assert.equal(await run('brush().smoothing'),.01);assert.equal(await run('preset'),'ink');
 await click('presetName');await press('Remove Evening ink');await click('accept');
 assert.equal(await run('customBrushes.length'),0);console.log('custom brush save, reload, select and remove');
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);console.log('No network requests or page errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
