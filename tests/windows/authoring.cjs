'use strict';
// Exercise all new editing tools against the Windows adapter and the actual
// packaged renderer. This test can open files only in its disposable profile.
const {_electron:electron}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const folder=fs.mkdtempSync(path.join(__dirname,'run-authoring-'));
const target='Gió trên mái nhà.sora',fname=path.join(folder,target);
const file=x=>path.join(__dirname,x);
const errors=[];
async function launch(args=[]){
  const app=await electron.launch({
    executablePath:require('../windows/node_modules/electron'),
    args:[file('host.cjs'),...args],env:{...process.env,SORATELIER_TEST:folder},timeout:70000
  });
  try{
    const p=await app.firstWindow({timeout:60000});p.setDefaultTimeout(45000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    // Electron may report the initial blank document before the local HTML loads.
    await p.waitForFunction(()=>document.getElementById('loading')?.hidden&&typeof P!=='undefined'&&P?.film?.frames?.length>0,null,{polling:100,timeout:70000});
    assert.equal(await app.evaluate(({app})=>app.getPath('userData')),path.join(folder,'profile'));
    return {app,p}
  }catch(e){await app.close();throw e}
}

async function close(app){
 const done=app.waitForEvent('close',{timeout:60000});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await done
}
async function main(){
 console.log('Run dir',folder);
 const loc=name=>path.join(folder,name);
 let {app,p}=await launch();
 try{
   const choose=(name,type='save')=>app.evaluate((_,args)=>{global.__soraTest[args[1]]=args[0]},[name,type]);
   const events=()=>app.evaluate(()=>global.__soraTest.events);
   const click=id=>p.locator('#'+id).click();
   const key=k=>p.keyboard.press(k);
   const option=label=>p.locator('#popover').getByRole('button',{name:label,exact:true}).click();
   const awaitSave=()=>p.waitForFunction(()=>!busy&&!dirty&&savedLabel!=='Saving…',null,{polling:100,timeout:90000});
   const awaitOpen=()=>p.waitForFunction(()=>!busy&&$('notify').textContent.startsWith('Opened '),null,{polling:100,timeout:90000});
   const drag=async points=>{
     const b=await p.locator('#surface').boundingBox();
     for(let i=0;i<points.length;i++){
       const [x,y]=points[i];await p.mouse.move(b.x+x*b.width,b.y+y*b.height,{steps:i?2:1});
       if(!i)await p.mouse.down()
     }
     await p.mouse.up()
   };

   const sig=()=>p.evaluate(()=>{
     const crc=c=>c?IPV.crc(context(c).getImageData(0,0,c.width,c.height).data):null;
     flushPaint();const r=P.film.reader();
     return {name:P.name,w:P.width,h:P.height,art:crc(surface),persp:P.perspective,active:P.active,
       layers:P.layers.map(l=>[l.name,l.drawing?.kind||'paint',l.drawing?IPV.crc(ArtData.pack(l.drawing)):null,crc(l.canvas),crc(l.mask)]),
       frames:P.film.frames.map((f,i)=>[f.kind,f.ms,IPV.crc(r.seek(i).data)])}
   });
   const exported=async (name,label)=>{
     await choose(name);await click('export');await option(label);
     await p.waitForFunction(name=>!busy&&$('notify').textContent.includes('Exported')&&$('notify').textContent.includes(name),name,{polling:90,timeout:90000});
     return fs.readFileSync(loc(name))
   };
   const hand=async (id,x,y)=>{
      const b=await p.locator(id).boundingBox();assert(b);
      await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
      await p.mouse.move(b.x+b.width/2+x,b.y+b.height/2+y,{steps:6});await p.mouse.up()
   };
   if(process.env.SORATELIER_PACKED_TEST==='1')assert.ok((await p.url()).includes('app.asar'));
   await key('Control+n');await p.fill('#newName','Gió trên mái nhà');await p.fill('#newW','880');await p.fill('#newH','640');await click('accept');
   await click('navCreate');await option('New vector layer');await click('art-pen');
   await drag([[.12,.6]]);await drag([[.39,.19],[.53,.17]]);await drag([[.77,.67]]);await drag([[.12,.6]]);
   assert.ok(await p.evaluate(()=>ArtTools.item().closed));await click('vStyle');await click('vHasFill');await click('closeArtStyle');
   await click('art-select');await hand('#artGuides rect:last-of-type',21,16);
   const shape=await exported('Đường cong.svg','Current layer SVG');
   assert.ok(shape.toString('utf8').includes('<path d="M'));assert.ok(shape.toString('utf8').includes('C'));
   await key('o');await click('vpMode2');await click('vpAxis1');await click('vpPlace');
   await hand('#vpLines circle >> nth=0',46,-32);await click('vpDone');
   assert.ok(await p.evaluate(()=>P.perspective.points[0].x>.1));await click('art-line');await drag([[.21,.84],[.59,.28]]);
   const residual=await p.evaluate(()=>{
     const [a,b]=ArtTools.item().nodes,v=P.perspective.points[1];
     return Math.abs((b.x-a.x)*(a.y-P.height*v.y)-(b.y-a.y)*(a.x-P.width*v.x))
   });assert.ok(residual<.01);
   await key('o');await click('vp-visible');await click('vpClose');
   await key('c');await click('addPanels');await click('layout-hero');await click('accept');
   await click('art-split');await drag([[.53,.01],[.36,.49]]);
   assert.equal(await p.evaluate(()=>A().drawing.items.length),4);
   await click('panelPaint');await drag([[.12,.19],[.35,.37]]);
   assert.ok(await p.evaluate(()=>A().mask&&!A().drawing));
   await key('t');await click('addBalloon');await p.fill('#words','Trên mái nhà\nA little letter');await p.fill('#fontSize','34');await click('accept');
   await hand('#artGuides circle[fill="#d38300"]',-89,13);
   await choose(target);await key('Control+s');await awaitSave();
   const original=await sig(),saved=fs.readFileSync(fname);assert(saved.length>2000);
   assert.deepEqual(original.layers.map(l=>l[1]),['paint','vector','paint','text','panels']);
   assert.ok(original.frames.length>=8);assert.equal(original.persp.count,2);
   console.log('Windows editable paths, SVG, perspective snapping, split frame, masked paint and lettering',original.art);
   const psd=await exported('Letter.psd','Photoshop (.psd)');assert.equal(psd.subarray(0,4).toString(),'8BPS');
   const png=await exported('Letter.png','PNG image');assert.equal(png.readUInt32BE(),0x89504e47);
   const count=(await events()).length;
   await click('editText');await p.fill('#words','Thư cho ai?');await p.selectOption('#balloon','oval');await click('accept');
   await key('Control+s');await awaitSave();
   const updated=await sig();assert.notEqual(updated.art,original.art);
   assert.equal((await events()).length,count);assert.ok(!saved.equals(fs.readFileSync(fname)));assert.ok(psd.equals(fs.readFileSync(loc('Letter.psd'))));
   assert.ok(png.equals(fs.readFileSync(loc('Letter.png'))));
   await close(app);app=null;
   ({app,p}=await launch());assert.deepEqual(await sig(),updated);
   console.log('Windows Ctrl+S retained its native destination. Autosave restored every object, layer, guide and decoded frame.');
   await close(app);app=null;
   ({app,p}=await launch([fname]));await awaitOpen();assert.deepEqual(await sig(),updated);
   await click('editDrawing');assert.equal(await p.inputValue('#words'),'Thư cho ai?');await click('cancel');
   await p.locator('#stack .layer[data-index="1"] .lname').click();await click('editDrawing');await key('Shift+ArrowRight');
   assert.notEqual((await sig()).art,updated.art);await key('Control+z');assert.equal((await sig()).art,updated.art);
   // Undo restores pixels and records a new replay frame. Retain the local
   // session on close while keeping the previously saved file unchanged.
   await choose(1,'answer');await close(app);app=null;
   const src=fs.readFileSync(fname),broken=Buffer.from(src);
   // The manifest also mentions this file. Corrupt only the actual ZIP
   // member payload, leaving its redundant PNG and project metadata intact.
   const name=Buffer.from('data/art-1.json');
   let start=-1;
   for(let offset=0;offset+30<broken.length && broken.readUInt32LE(offset)===0x04034b50;){
     const size=broken.readUInt32LE(offset+18),length=broken.readUInt16LE(offset+26);
     const data=offset+30+length+broken.readUInt16LE(offset+28);
     if(broken.subarray(offset+30,offset+30+length).equals(name)){assert.ok(size>9);start=data;break}
     offset=data+size;
   }
   assert.ok(start>0 && start+9<broken.length);broken[start+9]^=66;
   fs.writeFileSync(loc('Recovered.sora'),broken);
   ({app,p}=await launch([loc('Recovered.sora')]));await p.waitForFunction(()=>dialog.open&&P.recovered&&!busy);
   assert.equal((await sig()).art,updated.art);assert.equal((await sig()).layers[1][1],'paint');await click('accept');
   await choose('Recovered safely.sora');await key('Control+s');await awaitSave();
   assert.ok(fs.existsSync(loc('Recovered safely.sora')));assert.deepEqual(fs.readFileSync(loc('Recovered.sora')),broken);
   assert.deepEqual(fs.readFileSync(fname),src);await close(app);app=null;
   console.log('Command-line reopen and recovery copy preserved both source files.');
   assert.deepEqual(errors,[]);assert(!fs.readdirSync(folder).some(x=>x.endsWith('.tmp')));
   console.log('PASS authoring.cjs');
 }catch(e){
   console.error(e.stack,errors);
   if(p&&!p.isClosed()){
     console.error(await p.evaluate(()=>[tool,$('notify').textContent,dialog.innerText,savedLabel,Workshop.current?.kind]).catch(()=>null));
     await p.screenshot({path:path.join(folder,'failed.png')}).catch(()=>{})
   }
   throw e
 }finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{})}
}
main().catch(()=>{process.exitCode=1});
