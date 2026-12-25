'use strict';
const {run,assert,slide,snap}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(20000);
 const click=id=>p.locator('#'+id).click();
 const ready=()=>p.waitForFunction(()=>Workshop.current?.kind==='filters'&&!$('previewApply').disabled);
 const waitSlider=(id,v)=>slide(p,'fx-'+id,v);
 const scene=async()=>await p.evaluate(()=>{
   const crc=c=>IPV.crc(context(c).getImageData(0,0,c.width,c.height).data);
   flushPaint();return {img:crc(surface),layer:crc(A().canvas),count:P.layers.length,history:undoList.length,frames:P.film.frames.length,
     vis:P.layers.map(l=>l.visible),revision}
 });
 // Even a single unit of alpha must retain its original color on a flat image.
 const solid=await p.evaluate(()=>{
   let count=0;
   for(const a of [1,3,18,77,128,255])for(const [w,h] of [[1,1],[1,29],[37,1],[33,27]]){
     const src=new Uint8ClampedArray(w*h*4);
     for(let i=0;i<src.length;i+=4)src.set([167,43,223,a],i);
     for(const kind of ['gaussian','sharpen']){
       for(const radius of [1,3,18,72]){
         const dst=filterPixels(src,w,h,kind,{radius,mix:100,amount:140},null,false);
         if(!dst.every((x,i)=>x===src[i]))throw Error('Color drift '+[a,w,h,kind,radius]);
         count++
       }
     }
   }
   return count
 });
 console.log('Uniform translucent filter cases',solid);
 const initial=await scene();await click('navFilters');await ready();
 assert.equal(await p.inputValue('#editSource'),'visible');
 await click('filterStyle');await click('filter-posterize');await ready();
 await waitSlider('levels',5);await ready();
 const look=await scene();assert.equal(look.layer,initial.layer);assert.equal(look.revision,initial.revision);assert.notEqual(look.img,initial.img);
 await click('previewApply');const copy=await scene();
 assert.equal(copy.img,look.img);assert.equal(copy.count,initial.count+1);assert.equal(copy.vis.filter(x=>x).length,1);
 await p.keyboard.press('Control+z');const undone=await scene();assert.equal(undone.img,initial.img);assert.deepEqual(undone.vis,initial.vis);
 await p.keyboard.press('Control+y');assert.equal((await scene()).img,copy.img);
 const names=await p.evaluate(()=>{
   const w=335,h=277,c=canvas(w,h),g=context(c);
   const sky=layer('Sky',canvas(w,h));
   const d=g.createImageData(w,h);
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
     d.data[k]=(i*11+j)%256;d.data[k+1]=(i*7+j*13)%256;d.data[k+2]=(i*5+j*2)%256;
     d.data[k+3]=i>144&&i<175?0:(i*j)%256
   }
   g.putImageData(d,0,0);context(sky.canvas).fillStyle='#88a0ed';context(sky.canvas).fillRect(0,0,w,h);
   useProject({width:w,height:h,layers:[sky,layer('Art',c)],active:1,background:'#ffffff',name:'Filter study'},false);
   const outer=Marquee.polygon([{x:31,y:20},{x:312,y:28},{x:267,y:246},{x:42,y:215}]);
   selectRect(Marquee.combine(outer,{x:72,y:80,w:76,h:76},'subtract'));clearTimeout(saveTimer);
   return Object.keys(Filters.defs)
 });
 assert.equal(names.length,19);
 const before=await scene();
 for(const [i,name] of names.entries()){
    await p.evaluate(n=>{A().alphaLock=n%2===1},i);await p.keyboard.press('f');
    await click('filter-'+name);await ready();
    const preview=await scene();
    assert.equal(preview.layer,before.layer);assert.notEqual(preview.img,before.img,name);
    const check=await p.evaluate(()=>{
      const s=Workshop.current;
      const get=c=>context(c).getImageData(0,0,P.width,P.height).data;
      const a=get(s.preview),b=get(s.source);
      let outside=0,wrongAlpha=0;
      for(let j=0,k=0;j<P.height;j++)for(let i=0;i<P.width;i++,k+=4){
        if(s.lock&&a[k+3]!==b[k+3])wrongAlpha++;
        if(!Marquee.within(sel,i,j)&&(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2]||a[k+3]!==b[k+3]))outside++
      }
      return {outside,wrongAlpha}
    });assert.deepEqual(check,{outside:0,wrongAlpha:0},name);
    await click('previewApply');const applied=await scene();
    assert.equal(applied.img,preview.img,name+' commit equals preview');assert.equal(applied.count,2);assert.equal(applied.history,1);
    await p.keyboard.press('Control+z');assert.equal((await scene()).layer,before.layer,name+' undo');
    await p.keyboard.press('Control+Shift+z');assert.equal((await scene()).layer,applied.layer,name+' redo');
    await p.keyboard.press('Control+z')
 }
 await p.evaluate(()=>{A().alphaLock=false;selectRect(null)});
 await click('navFilters');await click('filter-hsl');await ready();
 await p.evaluate(()=>{
    for(let i=0;i<40;i++){const r=$('fx-hue');r.value=-100+i*6;r.dispatchEvent(new Event('input',{bubbles:true}))}
    $('filter-invert').click()
 });
 await ready();
 const invert=await p.evaluate(()=>{
   const s=Workshop.current,src=context(s.source).getImageData(110,75,1,1).data,dst=context(s.preview).getImageData(110,75,1,1).data;
   return {src:[...src],dst:[...dst],kind:s.lastFilter}
 });
 assert.equal(invert.kind,'invert');assert.equal(invert.src[3],invert.dst[3]);
 assert(invert.src.slice(0,3).every((v,i)=>Math.abs(255-v-invert.dst[i])<=3));
 await waitSlider('mix',0);await ready();assert.equal((await scene()).img,before.img);
 await click('previewApply');assert.equal((await scene()).history,0);
 await click('navFilters');await click('filter-motion');await click('previewCancel');
 await p.waitForTimeout(150);assert.equal((await scene()).img,before.img);
 await p.evaluate(()=>{A().locked=true;clearTimeout(saveTimer)});
 await click('navFilters');assert.equal(await p.locator('#workbench').isVisible(),false);
 console.log(names.length,'filters, visible copy, selection hole, alpha lock, latest preview, cancel, undo and redo passed')
});
