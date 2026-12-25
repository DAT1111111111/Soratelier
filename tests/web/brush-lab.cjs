'use strict';
const {run,assert,slide,snap,save,stroke,go,fs,file}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(15000);
 const click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k),ev=(fn,a)=>p.evaluate(fn,a);
 const drag=async(id,pts,steps=9)=>{
   const b=await p.locator('#'+id).boundingBox();
   for(let i=0;i<pts.length;i++){const [x,y]=pts[i];await p.mouse.move(b.x+x*b.width,b.y+y*b.height,{steps:i?steps:1});if(!i)await p.mouse.down()}
   await p.mouse.up()
 };
 const open=async()=>{await click('presetName');await click('createBrush');await p.waitForSelector('#tipDrawing')};
 const crc=id=>ev(id=>{const c=$(id);return IPV.crc(context(c).getImageData(0,0,c.width,c.height).data)},id);
 const project=()=>ev(()=>{const c=A().canvas;flushPaint();return [IPV.crc(context(c).getImageData(0,0,c.width,c.height).data),revision,P.film.frames.length]});
 const sampleStroke=()=>ev(()=>{
   const c=canvas(600,200),g=context(c),ink=new InkEngine(c.width,c.height);
   const points=Array.from({length:55},(_,i)=>({x:40+9*i,y:90+Math.cos(i*.11)*52,t:i*5,pen:true,p:(i+1)/55}));
   ink.begin(g,{...brush(),color:'#247a85',pressure,tool:'brush',preset,seed:13579},points[0]);
   for(const point of points.slice(1))ink.move(point,true);
   ink.end();
   return IPV.crc(g.getImageData(0,0,c.width,c.height).data)
 });
 const art=await project();await open();await p.waitForTimeout(140);await snap(p,'brush-creator');
 const defaultTip=await crc('tipDrawing'),defaultPad=await crc('tipTest');
 await click('clearTip');await click('accept');assert.match(await p.innerText('#error'),/Draw or load/);
 await click('undoTip');assert.equal(await crc('tipDrawing'),defaultTip);
 await click('clearTip');
 await drag('tipDrawing',[[.18,.22],[.45,.12],[.82,.32],[.73,.48],[.57,.82],[.24,.66],[.18,.22]]);
 await slide(p,'tipPen',32);await drag('tipDrawing',[[.41,.38],[.53,.59]]);
 await click('eraseTip');await drag('tipDrawing',[[.52,.48],[.63,.51]]);
 await click('drawTip');await click('fitTip');
 await p.fill('#tipName','Lagoon 印 01');await slide(p,'lab-size',98);await slide(p,'lab-spacing',128);
 await slide(p,'lab-angle',11);await click('labTab1');await slide(p,'lab-rotationJitter',30);await slide(p,'lab-scatter',12);
 await slide(p,'lab-sizeJitter',21);await slide(p,'lab-inkJitter',14);await click('lab-follow');
 await click('labTab2');await slide(p,'lab-pressureMin',37);await slide(p,'lab-pressureCurve',100);
 await p.waitForTimeout(120);assert.notEqual(await crc('tipTest'),defaultPad);
 await click('padClear');await p.waitForTimeout(75);const blank=await crc('tipTest');
 await drag('tipTest',[[.08,.74],[.34,.25],[.45,.48],[.79,.27],[.94,.72]]);
 await p.waitForTimeout(100);assert.notEqual(await crc('tipTest'),blank);
 await click('labTab0');await snap(p,'brush-stamp');
 const filename=await save(p,()=>click('exportBrush'),'lagoon.sorabrush');
 assert.equal(filename,'Lagoon 印 01.sorabrush');
 const saved=JSON.parse(fs.readFileSync(file('lagoon.sorabrush'),'utf8'));
 assert.equal(saved.settings.size,98);assert.equal(saved.settings.rotationJitter,30);assert.equal(saved.settings.spacing,1.28);
 assert(saved.settings.stamp.length>30000);assert.deepEqual(await project(),art);
 await click('accept');assert.equal(await ev(()=>customBrushes.length),1);assert.equal(await ev(()=>brush().stamp),saved.settings.stamp);
 const originalStroke=await sampleStroke();
 assert.equal(await p.inputValue('#brushSize'),'98');
 await stroke(p,[[.2,.4],[.48,.27],[.79,.56]],15);
 const ink=await project();assert.notEqual(ink[0],art[0]);await key('Control+z');assert.equal((await project())[0],art[0]);
 await key('Control+y');assert.equal((await project())[0],ink[0]);
 await click('presetName');await snap(p,'brush-saved');await p.locator('.editBrush').first().click();
 await p.fill('#tipName','Edited shape');await click('shape-leaf');await click('copyBrush');
 assert.equal(await ev(()=>customBrushes.length),2);assert.notEqual(await ev(()=>brush().stamp),saved.settings.stamp);
 await click('presetName');await p.locator('.editBrush').first().click();await p.fill('#tipName','Ink leaf');await click('accept');
 assert.equal(await ev(()=>customBrushes[0].name),'Ink leaf');
 await ev(async()=>{clearTimeout(saveTimer);await StudioFiles.saveLocal(P,true)});
 await p.reload();await p.waitForFunction(()=>document.getElementById('loading')?.hidden);
 assert.equal(await ev(()=>customBrushes.length),2);await click('presetName');
 await p.locator('.brushItem').filter({hasText:'Lagoon 印 01'}).click();
 assert.equal(await ev(()=>brush().stamp),saved.settings.stamp);
 assert.equal(await sampleStroke(),originalStroke);
 await open();await p.setInputFiles('#tipFile',file('lagoon.sorabrush'));await p.waitForFunction(()=>$('tipName').value.includes('Lagoon'));
 await click('accept');assert.equal(await ev(()=>customBrushes.length),3);assert.equal(await ev(()=>brush().stamp),saved.settings.stamp);
 assert.equal(await sampleStroke(),originalStroke);
 await open();await p.setInputFiles('#tipFile',{name:'bad.sorabrush',mimeType:'application/octet-stream',buffer:Buffer.from('{"format":"soratelier-brush","version":1,"settings":{"stamp":"bogus"}}')});
 await p.waitForFunction(()=>!!$('error').textContent);assert.match(await p.innerText('#error'),/valid/);
 const png=await ev(()=>{const c=canvas(130,78),g=context(c);g.fillStyle='white';g.fillRect(0,0,130,78);g.fillStyle='black';g.beginPath();g.arc(60,31,19,0,Math.PI*2);g.fill();return c.toDataURL().split(',')[1]});
 await p.setInputFiles('#tipFile',{name:'dot.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await p.waitForFunction(()=>!$('tipRead').hidden);assert.equal(await p.inputValue('#tipRead'),'dark');
 const dark=await crc('tipDrawing');await p.selectOption('#tipRead','light');assert.notEqual(await crc('tipDrawing'),dark);
 await click('cancel');await key('m');await stroke(p,[[.14,.2],[.82,.73]]);
 await key('b');await open();await click('tipFromLayer');assert(await ev(()=>BrushLab.stampFrom($('tipDrawing')).some(v=>v>0)));
 const layerShape=await crc('tipDrawing');await click('tipFromVisible');
 assert.notEqual(await crc('tipDrawing'),layerShape);
 assert(await ev(()=>BrushLab.stampFrom($('tipDrawing')).some(v=>v>0)));
 await click('tipFromLayer');
 const size=await ev(()=>{
   const tip=canvas(160,160),c=canvas(3200,2400);context(c).fillRect(623,483,2,1);
   BrushLab.imageTip(tip,c,'alpha');
   const marks=BrushLab.stampFrom(tip),bounds=[];
   for(let i=0;i<marks.length;i++)if(marks[i]>127)bounds.push(i);
   return bounds.length
 });assert(size>5000&&size<17000,'Pixel stamp area '+size);
 await p.setViewportSize({width:1024,height:650});await snap(p,'brush-compact');
 await p.setViewportSize({width:390,height:800});await snap(p,'brush-phone');
 await click('cancel');assert.deepEqual((await project())[0],ink[0]);
 console.log('Draw, erase, pad, undo, selection, import, brush file, preset editing, pressure controls, persistence and actual canvas strokes passed')
});
