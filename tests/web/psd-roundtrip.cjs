'use strict';
const {run,save,assert,file,fs,snap}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(24000);
 const exportFile=async(name)=>await save(p,async()=>{
   await p.click('#export');
   await p.locator('#popover').getByRole('button',{name:'Photoshop (.psd)',exact:true}).click()
 },name);
 const [chooser]=await Promise.all([p.waitForEvent('filechooser'),(async()=>{
    await p.click('#navFile');await p.locator('#popover').getByRole('button',{name:'Open Photoshop PSD',exact:true}).click()
 })()]);
 await chooser.setFiles(file('fixtures/bay.psd'));
 await p.waitForFunction(()=>P.name==='bay'&&!busy||document.querySelector('#dialog[open]'));
 const status=await p.evaluate(()=>({
    name:P.name,stack:P.layers.map(l=>[l.name,l.depth||0,l.blend,Math.round(255*l.opacity),l.visible,!!l.mask,l.locked,!!l.closed]),
    notes:P.warnings,dialog:document.querySelector('#dialog[open]')?.innerText,
    pixels:[[148,10],[25,30],[40,50],[48,60],[17,78],[59,24]].map(pt=>[...context(compositeProject(P)).getImageData(...pt,1,1).data])
 }));
 console.log('Read',JSON.stringify(status));
 assert.equal(status.name,'bay');
 assert(!status.dialog,status.dialog);
 assert.deepEqual(status.stack.map(s=>s.slice(0,2)),[['Ocean',0],['Rock wall',2],['Shade',2],['Cliffs',1],['Vịnh Hạ Long',0],['Sun',0]]);
 const [,rock,shade,folder,islands]=status.stack;
 assert(status.stack[0][6]&&rock[5]&&islands[5]);assert(folder[7]);assert.equal(shade[2],'multiply');assert.equal(shade[3],145);assert(!shade[4]);assert.equal(islands[3],203);
 assert.deepEqual(status.pixels[0],[255,208,40,255]);assert.deepEqual(status.pixels[1],[186,226,247,255]);
 assert.deepEqual(status.pixels[4],status.pixels[1]);
 const details=await p.evaluate(async()=>{
    P.dpi=300;
    function digest(p){
      const [paper,wall,shade,cliffs,bay,sun]=p.layers;
      const pick=(c,x,y)=>[...context(c).getImageData(x,y,1,1).data];
      return [p.name,p.dpi,wall.name,wall.depth,wall.maskDisabled,cliffs.closed,bay.name,Math.round(255*bay.opacity),pick(wall.canvas,5,40),pick(shade.canvas,50,35),pick(wall.mask,0,0),pick(wall.mask,47,61),pick(bay.mask,23,70),pick(sun.canvas,145,10)]
    }
    const sora=await StudioFiles.decode(await StudioFiles.encode(P));
    const psd=await Photoshop.read(new File([await Photoshop.write(sora)],'bay.psd'));
    return [digest(P),digest(sora),digest(psd)]
 });
 console.log('Details',JSON.stringify(details));
 assert.deepEqual(details[1],details[0]);assert.deepEqual(details[2],details[0]);
 assert.deepEqual(details[0].slice(8,12),[[31,115,90,255],[160,190,250,255],[0,0,0,255],[97,97,97,255]]);
 assert.equal(await exportFile('psd-bay.psd'),'bay.psd');
 await save(p,()=>p.evaluate(()=>saveFile('png')),'psd-bay.png');
 await snap(p,'external-psd');
 const tr=await p.evaluate(async()=>{
   const width=83,height=57,low=layer('Base',canvas(width,height)),clip=layer('Light',canvas(width,height)),top=layer('空',canvas(width,height));
   low.mask=canvas(width,height);low.maskDisabled=true;low.maskDensity=1;low.alphaLock=true;
   const g=context(low.canvas);g.fillStyle='rgb(70,128,211)';g.fillRect(5,6,58,40);g.fillStyle='rgba(158,186,206,.55)';g.fillRect(65,8,12,38);
   const m=context(low.mask);m.fillStyle='white';m.fillRect(0,0,width,height);m.fillStyle='black';m.fillRect(10,10,16,19);
   const c=context(clip.canvas);c.fillStyle='#74cebf';c.fillRect(36,10,45,22);clip.clip=true;clip.blend='screen';clip.opacity=127/255;
   top.visible=false;
   useProject({name:'Glow',width,height,active:1,layers:[low,clip,top],background:null},false);
   const file=new File([await Photoshop.write(P)],'Glow.psd');
   const out=await Photoshop.read(file);
   return [out.layers.length,out.background,out.active,out.layers[0].maskDisabled,out.layers[0].alphaLock,out.layers[1].clip,out.layers[1].blend,out.layers[2].name,out.layers[2].visible];
 });
 console.log('Transparent',tr);
 assert.deepEqual(tr,[3,null,1,true,true,true,'screen','空',false]);
 await exportFile('psd-transparent.psd');
 await save(p,()=>p.evaluate(()=>saveFile('png')),'psd-transparent.png');
 const other=async n=>await p.evaluate(async data=>{
    const b=new File([Uint8Array.from(data)],'file.psd');
    const s=await Photoshop.read(b);
    return [s.width,s.height,s.layers.length,[...context(s.layers[0].canvas).getImageData(1,1,1,1).data],s.warnings];
 },[...fs.readFileSync(file('fixtures/'+n+'.psd'))]);
 const flat=await other('flat'),gray=await other('gray');
 console.log('Flat',JSON.stringify(flat),'gray',JSON.stringify(gray));
 assert.deepEqual(flat.slice(0,4),[11,13,1,[32,96,208,255]]);assert.deepEqual(gray.slice(0,4),[13,11,1,[153,153,153,255]]);assert(gray[4].length);
 for(const [tag,wanted] of [['rgb16',[165,172,190]],['gray16',[138,138,138]],['rgb32',[153,76,230]],['cmyk',null]]){
   const data=await other(tag);
   assert.deepEqual(data.slice(0,3),[27,19,1]);assert(data[4].some(x=>x.includes('converted')));
   if(wanted)assert(wanted.every((x,i)=>Math.abs(data[3][i]-x)<=1),tag+': '+data[3]);
   else assert(data[3][0]<data[3][1]&&data[3][0]<data[3][2],tag+': '+data[3]);
   console.log(tag+' converted',data[3])
 }
 const invalid=await p.evaluate(async input=>{
   const prev=P,errors=[];
   for(const mod of [b=>b.fill(0),b=>b[5]=2,b=>b[18]=1,b=>b[25]=9,b=>b.slice(0,28)]){
     let data=Uint8Array.from(input),change=mod(data);
     if(change instanceof Uint8Array)data=change;
     try{await Photoshop.read(new File([data],'invalid.psd'));errors.push('unexpected success')}
     catch(e){errors.push(e.message)}
   }
   return [P===prev,P.name,errors]
 },[...fs.readFileSync(file('fixtures/flat.psd'))]);
 console.log('Rejected',JSON.stringify(invalid));
 assert(invalid[0]&&invalid[1]==='Glow');assert(invalid[2].every(e=>e!=='unexpected success'));
});
