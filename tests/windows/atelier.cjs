'use strict';
// Exercise all new editing tools against the Windows adapter and the actual
// packaged renderer. This test can open files only in its disposable profile.
const {_electron:electron}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const folder=fs.mkdtempSync(path.join(__dirname,'run-atelier-'));
const target='Bến thuyền 02.sora',fname=path.join(folder,target);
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

const digest=p=>p.evaluate(()=>{
 flushPaint();
 const crc=c=>c?IPV.crc(context(c).getImageData(0,0,c.width,c.height).data):0;
 const film=P.film.reader();
 return {art:crc(surface),model:crc(compositeProject(P)),active:P.active,mask:LayerStack.isMask(),
   layers:P.layers.map(l=>[l.name,l.depth||0,!!l.folder,!!l.locked,!!l.alphaLock,!!l.clip,l.visible,Math.round(255*l.opacity),l.blend,crc(l.canvas),crc(l.mask),!!l.maskDisabled,Math.round(255*(l.maskDensity??1))]),
   frames:P.film.frames.map((f,i)=>[f.kind,f.ms,IPV.crc(film.seek(i).data)]),
   brushes:customBrushes.map(c=>[c.name,c.settings.stamp&&IPV.crc(TipLab.decodeStamp(c.settings.stamp))])}
});
async function close(app){
 const done=app.waitForEvent('close',{timeout:60000});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await done
}
async function main(){
 console.log('Run dir',folder);
 const loc=name=>path.join(folder,name);
 const psd='Full stack.psd',stamp='My stamp.sorabrush',incoming='Bến thuyền.psd';
 fs.copyFileSync(file('../tests/fixtures/bay.psd'),loc(incoming));
 const original=fs.readFileSync(loc(incoming));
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
   await choose(incoming,'open');await click('navFile');await option('Open Photoshop PSD');await awaitOpen();
   const start=await digest(p);
   assert.equal(start.layers.length,6);assert.equal(start.layers[4][0],'Vịnh Hạ Long');
   assert.equal(start.layers[1][1],2);assert(start.layers[4][10]&&start.layers[1][10]);assert.equal(start.art,start.model);
   await choose(target);await key('Control+s');await awaitSave();
   assert(fs.statSync(fname).size>1000);assert.deepEqual(fs.readFileSync(loc(incoming)),original);
   console.log('Opened independent PSD from Windows file dialog. Saved a separate .sora.');
   await click('presetName');await click('createBrush');await click('shape-leaf');
   await p.fill('#tipName','Lá dừa');
   await choose(stamp);await click('exportBrush');await p.waitForFunction(()=>!$('exportBrush').disabled&&$('notify').textContent.includes('exported'),null,{polling:100});
   const saved=JSON.parse(fs.readFileSync(loc(stamp),'utf8'));assert.equal(saved.name,'Lá dừa');
   await click('accept');
   await click('presetName');await click('createBrush');await p.setInputFiles('#tipFile',loc(stamp));
   await p.waitForFunction(()=>$('tipName').value==='Lá dừa 2',null,{polling:100});
   await click('accept');
   assert.equal((await digest(p)).brushes.length,2);
   console.log('Created, exported, imported and saved custom stamp brushes.');
   await key('Control+g');await click('newLayer');
   await p.evaluate(()=>{brush().size=26;brush().spacing=.72;setColor('#32298d');options()});
   await drag([[.15,.26],[.36,.47],[.83,.33]]);
   const ink=await digest(p);
   assert.equal(ink.layers.length,8);assert.notEqual(ink.art,start.art);assert.equal(ink.layers[6][1],1);
   await click('newMask');await click('maskBlack');await drag([[.42,.25],[.4,.67]]);
   const masked=await digest(p);
   assert(masked.mask);assert.notEqual(masked.art,ink.art);assert.equal(masked.layers[6][9],ink.layers[6][9]);assert.equal(masked.art,masked.model);
   await choose(psd);await click('export');await option('Photoshop (.psd)');
   await p.waitForFunction(()=>!busy&&$('notify').textContent.includes('Exported'),null,{polling:100,timeout:90000});
   const psdData=fs.readFileSync(loc(psd));assert.equal(psdData.subarray(0,4).toString(),'8BPS');
   const count=(await events()).length;
   await key('Control+s');await awaitSave();assert.equal((await events()).length,count);
   assert.deepEqual(fs.readFileSync(loc(psd)),psdData);assert.deepEqual(fs.readFileSync(loc(incoming)),original);
   const model=await digest(p);assert(model.frames.length>=5);
   assert.equal(model.art,masked.art);
   console.log('Custom stamp, new folder and mask applied. Layered PSD export preserved original Ctrl+S destination.');
   await close(app);app=null;
   ({app,p}=await launch([fname]));await awaitOpen();
   const after=await digest(p);assert.deepEqual(after,model);
   console.log('Native project relaunch matched all',model.layers.length,'items and',model.frames.length,'decoded frames, mask target and brushes.');
   await close(app);app=null;
   ({app,p}=await launch([loc(psd)]));await awaitOpen();
   const copy=await digest(p);
   assert.deepEqual(copy.layers,model.layers);assert.equal(copy.active,model.active);assert.equal(copy.art,model.art);
   assert.equal(copy.frames.length,1);
   await choose('From Photoshop.sora');await key('Control+s');await awaitSave();
   assert(fs.statSync(loc('From Photoshop.sora')).size>1000);
   assert.deepEqual(fs.readFileSync(loc(psd)),psdData);assert.deepEqual(errors,[]);
   await close(app);app=null;
   assert(!fs.readdirSync(folder).some(x=>x.endsWith('.tmp')));
   console.log('PSD command-line reopen, composite, editable hierarchy, saves and close OK. PASS')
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
