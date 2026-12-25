const {run,stroke,assert,slide,snap,save,file}=require('./kit.cjs');
run(async p=>{
 const click=id=>p.click('#'+id),key=k=>p.keyboard.press(k),read=s=>p.evaluate(s);
 const hash=()=>read('IPV.crc(context(A().canvas).getImageData(0,0,P.width,P.height).data)');
 const pixel=(x,y)=>p.evaluate(([x,y])=>Array.from(context(A().canvas).getImageData(x,y,1,1).data),[x,y]);
 const draw=a=>stroke(p,a,6);
 const mode=async m=>{await key('y');await click('ruler-'+m);await key('Escape')};
 const frames=()=>read('P.film.frames.length');
 const undoRedo=async(a,b)=>{assert.notEqual(a,b);await key('Control+z');assert.equal(await hash(),a);await key('Control+y');assert.equal(await hash(),b)};
 await key('Control+n');await p.fill('#newW','480');await p.fill('#newH','480');await p.fill('#newName','Miền Gió');await click('accept');
 assert.equal(await frames(),1);await key('p');assert.equal(await p.isDisabled('#filmPlay'),true);await click('closeReplay');
 await click('presetName');await p.fill('#brushSearch','nib');assert.equal(await p.locator('.brushItem:visible').count(),1);await key('Enter');
 assert.equal(await read('preset'),'calligraphy');await click('tune');await slide(p,'tipAngle',-18);await slide(p,'scatter',21);await slide(p,'spacing',11);await click('saveBrush');await p.fill('#brushName','Custom nib');await click('accept');
 await click('presetName');await click('preset-calligraphy');assert.equal(await read('brush().angle'),-43);
 await click('presetName');await p.getByRole('button',{name:'Custom nib',exact:true}).click();
 assert.deepEqual(await read('[brush().angle,brush().spacing,brush().scatter]'),[-18,.11,.21]);
 await click('presetName');await click('preset-pen');await slide(p,'brushSize',34);
 await mode('vertical');const blank=await hash();await draw([[.17,.3],[.32,.36]]);const a=await hash();
 assert.equal((await pixel(88,147))[3],255);assert.equal((await pixel(391,147))[3],255);
 assert.equal((await pixel(88,332))[3],0);
 await undoRedo(blank,a);assert.equal(await read('P.ruler.mode'),'vertical');
 await mode('horizontal');await draw([[.33,.18],[.44,.18]]);
 assert.equal((await pixel(180,394))[3],255);assert.equal((await pixel(180,86))[3],255);
 await mode('cross');await draw([[.1,.48],[.12,.46]]);
 for(const [x,y] of [[48,230],[431,230],[48,249],[431,249]])assert.equal((await pixel(x,y))[3],255);
 await key('y');await click('ruler-mirror');await slide(p,'rulerAngle',45);await click('placeOrigin');
 await draw([[.3,.25],[.4,.34]]);
 const [cx,cy]=await read('[P.ruler.cx,P.ruler.cy]');assert.ok(Math.abs(cx-.4)<.005&&Math.abs(cy-.34)<.005);
 await key('y');await click('resetOrigin');await click('ruler-kaleido');await slide(p,'rulerCount',5);await slide(p,'rulerAngle',19);
 assert.equal(await read('Rulers.transforms(P.ruler,480,480).length'),10);
 await key('Escape');await click('newLayer');await click('presetName');await click('preset-flower');
 const empty=await hash();assert.equal(empty,blank);await draw([[.52,.31],[.57,.27],[.58,.11]]);const flowers=await hash();await undoRedo(empty,flowers);
 await mode('radial');await key('l');await draw([[.52,.44],[.54,.21]]);const lines=await hash();await undoRedo(flowers,lines);
 await click('tool-eraser');await draw([[.52,.44],[.54,.21]]);await undoRedo(lines,await hash());
 console.log('Search, custom stamps, mirrored pen, rotated origin, kaleidoscope, radial line, eraser and single-step undo passed');
 await mode('off');await key('b');await click('presetName');await click('preset-pen');
 await click('newLayer');await slide(p,'brushSize',55);await read("setColor('#ed5134')");
 await draw([[.37,.33],[.37,.68]]);await read("setColor('#2650df')");await draw([[.49,.33],[.49,.68]]);
 const ink=await hash();const original=await pixel(220,240);
 await key('s');await slide(p,'brushSize',65);await slide(p,'brushAlpha',93);await draw([[.36,.5],[.56,.5]]);
 const smear=await hash(),smudged=await pixel(220,240);
 assert.ok(smudged[0]>original[0]+55,JSON.stringify({smudged,original}));await undoRedo(ink,smear);
 await key('k');await slide(p,'brushSize',95);await slide(p,'brushAlpha',86);await draw([[.42,.42],[.42,.62]]);
 const soft=await hash();await undoRedo(smear,soft);
 console.log('Smudge dragged pigment across two colors, blur changed the edge, undo and redo exact',original,smudged);
 const n=await frames(),b=await p.locator('#surface').boundingBox();
 await p.mouse.move(b.x+b.width*.34,b.y+b.height*.35);await p.mouse.down();await p.mouse.move(b.x+b.width*.6,b.y+b.height*.67,{steps:10});await p.waitForTimeout(160);await key('Escape');await p.mouse.up();
 assert.equal(await hash(),soft);assert.equal(await frames(),n);assert.equal(await read('P.film.pending'),null);
 await click('copyVisible');assert.equal(await read('P.layers.length'),4);const copy=await hash();
 await draw([[.35,.35],[.42,.64]]);assert.notEqual(await hash(),copy);await key('Control+z');await key('Control+z');assert.equal(await hash(),soft);
 const labels=await read('P.film.frames.map(f=>Reel.labels[f.kind])');for(const required of ['Brush','Line','Eraser','Smudge','Blur','Undo','Redo'])assert.ok(labels.includes(required),required);
 assert.equal(await read('(()=>{const pix=P.film.drawImage(surface);return P.film.prev.every((v,i)=>v===pix[i])})()'),true);
 await mode('cross');await key('y');await p.locator('.guideOptions input').uncheck();await key('Escape');
 assert.equal(await read("document.querySelector('#guides').childElementCount"),0);
 const check=await p.evaluate(async()=>{
  const q=await StudioFiles.decode(await StudioFiles.encode(P));
  return q.layers.map((l,j)=>{
   const pixels=l=>context(l.canvas).getImageData(0,0,P.width,P.height).data,a=pixels(P.layers[j]),b=pixels(l);
   let ct=0,m=0,diffAlpha=0,diffPremult=0;const examples=[];
   for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
    if(examples.length<3)examples.push([i%4,a[i],b[i],a[i|3]]);ct++;m=Math.max(m,Math.abs(a[i]-b[i]));
    if(i%4===3)diffAlpha++;
    if(Math.round(a[i]*a[i|3]/255)!==Math.round(b[i]*b[i|3]/255))diffPremult++
   }
   return {ct,m,diffAlpha,diffPremult,examples,source:IPV.crc(a),saved:IPV.crc(b)}
  })
 });
 console.log('Layer check',JSON.stringify(check.map(c=>c.ct)));assert.ok(check.every(c=>c.ct===0));
 await snap(p,'effect-check');await save(p,()=>click('save'),'effects.sora');
 const manifest=await read('({hash:IPV.crc(P.film.reader().seek(P.film.frames.length-1).data),frames:P.film.frames.length,ruler:P.ruler,layers:P.layers.length})');
 console.log('End state',JSON.stringify(manifest));
 await p.waitForFunction(()=>savedLabel==='Autosaved',{},{timeout:25000});await p.reload();await p.locator('#loading').waitFor({state:'hidden'});
 assert.deepEqual(await read('({hash:IPV.crc(P.film.reader().seek(P.film.frames.length-1).data),frames:P.film.frames.length,ruler:P.ruler,layers:P.layers.length})'),manifest);
 assert.equal(await hash(),soft);
 console.log('Cancel, one-step visible copy, guides excluded, autosave and timeline recovery passed')
});
