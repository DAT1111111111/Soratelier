const {run,snap,stroke,blank,model,obj,scene,point,pixel,near,bar,grip,assert,slide}=require('./art-kit.cjs');
run(async p=>{
 const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),settings=()=>p.evaluate(()=>P.perspective);
 const bounds=()=>p.evaluate(()=>{
  const a=context(A().canvas).getImageData(0,0,P.width,P.height).data;let x0=Infinity,x1=0,y0=Infinity,y1=0,count=0;
  for(let i=0;i<a.length;i+=4)if(a[i+3]>8){const x=(i/4)%P.width,y=Math.floor(i/4/P.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);count++}
  return {x0,x1,y0,y1,count}
 });
 await blank(p);const unchanged=await p.evaluate(()=>surface.toDataURL());await key('o');await click('vpMode1');
 assert.equal((await settings()).count,1);const clip=await p.evaluate(()=>$('vpClip').firstElementChild.getBBox().width);
 assert.ok(clip>600);assert.equal(await p.locator('#vpLines g path').count(),7);assert.equal(await p.locator('#vpLines circle').count(),1);
 await slide(p,'vp-rays',26);await slide(p,'vp-opacity',64);
 assert.deepEqual(await p.evaluate(()=>[P.perspective.rays,P.perspective.opacity]),[26,.64]);
 await click('vpAxis1');await click('vpClose');await slide(p,'brushSize',8);
 await stroke(p,[[.11,.23],[.4,.33],[.53,.17],[.82,.55]],8);
 const horizontal=await bounds();assert.ok(horizontal.x0<100&&horizontal.x1>630&&horizontal.y0>130&&horizontal.y1<146,JSON.stringify(horizontal));
 await key('Control+z');await p.keyboard.down('Control');await stroke(p,[[.1,.2],[.7,.6]],12);await p.keyboard.up('Control');
 const free=await bounds();assert.ok(free.y1-free.y0>219);
 await key('Control+z');await click('perspective');await click('vpAxis2');await click('vp-visible');await click('vpClose');
 assert.equal(await p.isVisible('#vpLines'),false);await key('l');await stroke(p,[[.28,.11],[.8,.82]]);
 const vertical=await bounds();assert.ok(vertical.y1-vertical.y0>400&&vertical.x1-vertical.x0<=12);
 await key('Control+z');await bar(p,'Perspective ruler');await click('vp-visible');await click('vpMode2');await click('vpAxisauto');await click('vpClose');
 await key('b');await stroke(p,[[.2,.71],[.21,.6],[.5,.2]],12);
 const locked=await bounds();assert.ok(locked.x1-locked.x0<14&&locked.y1-locked.y0>250,JSON.stringify(locked));await key('Control+z');
 console.log('Horizontal brush, vertical line with grid hidden, Ctrl bypass, Auto stays locked until pen-up');
 await key('o');await click('vpMode3');await click('vpPlace');
 const defaults=await settings();assert.equal(await p.locator('#vpLines text').allTextContents().then(x=>x.join('')),'ABC');
 await grip(p,'#vpLines circle >> nth=0',77,36);await click('vpCancel');assert.deepEqual(await settings(),defaults);
 await key('o');await click('vpPlace');await grip(p,'#vpLines circle >> nth=0',115,-45);await grip(p,'#vpLines circle >> nth=2',-34,-92);await key('Enter');
 const moved=await settings();assert.ok(moved.points[0].x>defaults.points[0].x+.1);assert.ok(moved.points[2].y<defaults.points[2].y-.1);
 await key('Control+z');assert.deepEqual(await settings(),defaults);await key('Control+Shift+z');assert.deepEqual(await settings(),moved);
 assert.equal(await p.evaluate(()=>surface.toDataURL()),unchanged);
 await key('o');await click('vpAxis0');await click('vpClose');await key('n');await click('art-line');await stroke(p,[[.85,.83],[.51,.12]]);
 const vp=moved.points[0],rayDistance=(a,b)=>Math.abs((a.x-800*vp.x)*(b.y-a.y)-(a.y-600*vp.y)*(b.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y);
 const [a,b]=(await obj(p)).nodes;near(rayDistance(a,b),0,.001);
 await click('art-pencil');await stroke(p,[[.71,.77],[.45,.46],[.5,.55],[.27,.25]],9);const ns=(await obj(p)).nodes;
 assert.ok(ns.length>=2);for(const n of ns.slice(1))if(Math.hypot(n.x-ns[0].x,n.y-ns[0].y)>1)near(rayDistance(ns[0],n),0,.001);
 await click('art-pen');await point(p,.75,.56);await point(p,.29,.81);const pen=(await obj(p)).nodes;near(rayDistance(...pen),0,.001);
 await key('Enter');await key('o');await click('vp-snap');await click('vpClose');await click('art-line');
 await stroke(p,[[.85,.83],[.51,.12]]);const end=(await obj(p)).nodes[1];near(end.x,408,1);near(end.y,72,1);
 await key('o');await click('vpMode0');await click('vpClose');assert.equal(await settings(),null);assert.equal(await p.isVisible('#vpLines'),false);
 console.log('Cancel, place, undo all three VPs, guides excluded, projected vector paths, snap and grid independent');
});
