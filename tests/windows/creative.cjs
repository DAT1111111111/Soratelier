'use strict';
// Exercise all new editing tools against the Windows adapter and the actual
// packaged renderer. This test can open files only in its disposable profile.
const {_electron:electron}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const folder=fs.mkdtempSync(path.join(__dirname,'run-creative-'));
const target='Coastal light.sora',fname=path.join(folder,target);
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
const hash=p=>p.evaluate(()=>{
  flushPaint();const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
  return {art:crc(surface),model:crc(compositeProject(P)),active:crc(A().canvas),layerCount:P.layers.length,
    frames:P.film.frames.length,undo:undoList.length,mask:sel?.mask?IPV.crc(sel.mask):0,box:sel?[sel.x,sel.y,sel.w,sel.h]:null}
});
const digest=p=>p.evaluate(()=>{
  const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
  const reader=P.film.reader();
  return {art:crc(compositeProject(P)),layers:P.layers.map(l=>[l.name,l.visible,l.opacity,crc(l.canvas)]),active:P.active,
    frames:P.film.frames.map((f,i)=>[f.kind,f.ms,IPV.crc(reader.seek(i).data)])}
});
async function close(app){
  const done=app.waitForEvent('close',{timeout:60000});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close()).catch(()=>{});await done
}
async function main(){
  console.log('Run dir',folder);
  let {app,p}=await launch();
  try{
    const click=id=>p.locator('#'+id).click();
    const key=k=>p.keyboard.press(k);
    const drag=async coords=>{
      const b=await p.locator('#surface').boundingBox();
      for(let i=0;i<coords.length;i++){
        const [x,y]=coords[i];await p.mouse.move(b.x+b.width*x,b.y+b.height*y,{steps:i?9:1});
        if(!i)await p.mouse.down()
      }
      await p.mouse.up()
    };
    const ready=()=>p.waitForFunction(()=>Workshop.current?.kind==='filters'&&!$('previewApply').disabled,null,{polling:60});
    const set=async(id,n)=>p.locator('#'+id).evaluate((el,v)=>{
      el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))
    },n);
    assert.deepEqual(await p.locator('#tools [data-tool]').evaluateAll(items=>items.map(el=>el.dataset.tool).sort()),
    'brush eraser smudge blur liquify bucket gradient drop select lasso wand move transform line rect circle vector text panels hand'.split(' ').sort());
    console.log('Isolated Windows editor ready');await click('tool-wand');await set('wandTolerance',6);await drag([[.29,.30]]);
    const low=await hash(p);assert(low.box);
    await set('wandTolerance',255);
    assert.deepEqual((await hash(p)).box,[0,0,1440,1080]);
    await set('wandTolerance',6);assert.deepEqual((await hash(p)).box,low.box);
    await key('Control+d');await click('tool-lasso');
    await drag([[.51,.24],[.71,.16],[.89,.33],[.84,.75],[.57,.70],[.5,.5],[.51,.24]]);
    const drawn=await hash(p);assert(drawn.mask);assert.equal(drawn.undo,0);
    await key('Control+t');await p.locator('#workbench').waitFor();
    assert.equal(await p.inputValue('#editSource'),'visible');
    assert.equal(await p.locator('#poseGuides [data-grip]').count(),10);
    await click('flipH');const flipped=await hash(p);
    assert.notEqual(flipped.art,drawn.art);assert.equal(flipped.model,drawn.model);
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
    await p.waitForFunction(()=>$('notify').textContent.includes('cancel the preview'),null,{polling:65});
    assert.equal(await p.evaluate(()=>Workshop.current.kind),'transform');
    await click('previewCancel');assert.deepEqual(await hash(p),drawn);
    console.log('Preview protected on close');await click('tool-liquify');await click('copyVisible');
    const copy=await hash(p);assert.equal(copy.layerCount,drawn.layerCount+1);
    await p.selectOption('#warpMode','pinch');await set('brushSize',250);
    await drag([[.67,.38],[.71,.41],[.74,.46]]);
    const warped=await hash(p);assert.notEqual(warped.model,copy.model);
    await key('Control+z');assert.equal((await hash(p)).model,copy.model);await key('Control+y');
    assert.equal((await hash(p)).model,warped.model);
    await click('tool-transform');await click('distortMode');
    const grip=await p.locator('#poseGuides [data-grip="corner1"]').boundingBox();
    const x=grip.x+grip.width/2,y=grip.y+grip.height/2;
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-30,y+12,{steps:7});await p.mouse.up();
    const preview=await hash(p);assert.notEqual(preview.art,warped.art);
    await click('previewApply');const posed=await hash(p);assert.equal(posed.model,preview.art);
    assert.notEqual(posed.mask,warped.mask);assert.equal(posed.undo,warped.undo+1);
    console.log('Transform and Liquify committed');await key('f');await ready();assert.equal(await p.locator('.fxTile').count(),19);
    await click('filterDetail');await click('filter-glow');await set('fx-radius',12);await set('fx-mix',72);await ready();
    const look=await hash(p);assert.notEqual(look.art,posed.art);assert.equal(look.model,posed.model);
    const before=await p.locator('#previewBefore').boundingBox();
    await p.mouse.move(before.x+15,before.y+12);await p.mouse.down();assert.equal((await hash(p)).art,posed.art);
    await p.mouse.up();assert.equal((await hash(p)).art,look.art);
    await click('previewApply');await key('Control+d');const applied=await hash(p);
    assert.equal(applied.art,look.art);assert.equal(applied.model,look.art);
    assert.equal(applied.undo,posed.undo+1);assert(applied.frames>drawn.frames);
    console.log('Filter preview matched saved pixels');await key('p');await p.waitForFunction(()=>$('replay').open,null,{polling:80});await click('closeReplay');
    await app.evaluate((_,name)=>{global.__soraTest.save=name},target);
    await key('Control+s');await p.waitForFunction(()=>!busy&&!dirty&&savedLabel!=='Saving…',null,{polling:90,timeout:90000});
    assert(fs.statSync(fname).size>10000);const a=await digest(p);
    console.log('Wand, lasso, liquify, distort, filter, Before, close protection, replay and save passed',a.layers.length,'layers',a.frames.length,'frames');
    await close(app);app=null;
    ({app,p}=await launch([fname]));
    await p.waitForFunction(()=>!busy&&$('notify').textContent.startsWith('Opened '),null,{polling:100,timeout:90000});
    const b=await digest(p);assert.deepEqual(b,a);assert.deepEqual(errors,[]);
    await close(app);app=null;
    console.log('Native reopen matched every layer and decoded frame. PASS')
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
