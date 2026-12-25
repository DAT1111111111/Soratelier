const {run,snap,stroke,blank,model,obj,scene,point,pixel,near,bar,grip,assert,slide,save,go,file,fs}=require('./art-kit.cjs');
run(async p=>{
 const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),ev=f=>p.evaluate(f);
 const exportLayer=async name=>{
   await click('export');await save(p,()=>p.locator('#popover .item').filter({hasText:'Current layer SVG'}).click(),name+'.svg');
   const bytes=fs.readFileSync(file(name+'.svg'),'utf8');
   const res=await p.evaluate(async markup=>{
    const dom=new DOMParser().parseFromString(markup,'image/svg+xml'),err=dom.querySelector('parsererror');
    if(err)throw Error(err.textContent);
    if(dom.querySelector('foreignObject,script,[onload]'))throw Error('Unexpected markup');
    const u=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml'}));
    const im=new Image();im.src=u;try{await im.decode()}finally{URL.revokeObjectURL(u)}
    const c=canvas(),g=context(c),ref=copyCanvas(A().canvas);if(A().mask)LayerMasks.cover(ref,A().mask,A().maskDensity);
    g.drawImage(im,0,0);const buf=c=>context(c).getImageData(0,0,P.width,P.height).data,a=buf(c),b=buf(ref);
    let total=0,diff=0,visible=0;for(let i=3;i<a.length;i+=4){diff+=Math.abs(a[i]-b[i]);total+=b[i];visible+=a[i]}
    return {ratio:diff/total,visible:visible/total,text:dom.querySelector('text')?.textContent}
   },bytes);
   console.log(name,res);return {bytes,...res}
 };
 await blank(p,800,600);await key('n');await click('art-circle');await stroke(p,[[.15,.15],[.85,.85]]);
 await click('art-select');await click('vStyle');await slide(p,'vFill','#ffeace');await click('closeArtStyle');
 await click('art-pen');await point(p,.1,.7);await stroke(p,[[.45,.25],[.6,.24]]);await point(p,.9,.72);await key('Enter');await point(p,.45,.25);
 await click('vStyle');await slide(p,'vWeight',245);await click('closeArtStyle');
 const shape=await exportLayer('paths');assert.ok(shape.bytes.includes('C'));assert.ok(shape.bytes.includes('A'));assert.ok(shape.ratio<.006);
 await click('newMask');await click('maskBlack');await key('b');await slide(p,'brushSize',122);await stroke(p,[[.48,.16],[.48,.85]]);
 await click('maskDone');const masked=await exportLayer('mask');assert.ok(masked.bytes.includes('data:image/png;base64,'));assert.ok(masked.ratio<.007);
 await key('t');await click('addBalloon');const text='<script> & “mưa” 🌧\nĐợi tớ…';
 await p.fill('#words',text);await p.fill('#fontSize','39');await p.fill('#outline','2');await click('accept');
 const lettering=await exportLayer('type');assert.equal(lettering.text,text.replace('\n',''));assert.ok(lettering.ratio<.005);
 await key('c');await click('addPanels');await click('layout-manga');await click('accept');const page=await exportLayer('frames');
 assert.ok(page.bytes.includes('<polygon'));assert.ok(page.ratio<.008);
 console.log('Editable curves, variable width, mask, safe Unicode text and polygon SVG exports open as images');
});
