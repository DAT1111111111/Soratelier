'use strict';
const $=s=>document.getElementById(s),stage=$('stage'),surface=$('surface'),paper=$('paper'),pop=$('popover'),dialog=$('dialog');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// Editable buffers are read back for tile undo, color sampling and filters.
// Use one backing mode throughout their life so half-alpha rounding is stable.
const context=c=>c.getContext('2d',{willReadFrequently:true});
function canvas(w=P.width,h=P.height){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function copyCanvas(c){let b=canvas(c.width,c.height);context(b).drawImage(c,0,0);return b}
function layer(name,c=canvas()){return {name,canvas:c,visible:true,locked:false,alphaLock:false,clip:false,opacity:1,blend:'source-over'}}
const modes={'source-over':'Normal',multiply:'Multiply',screen:'Screen',overlay:'Overlay',darken:'Darken',lighten:'Lighten','color-dodge':'Color Dodge','color-burn':'Color Burn','hard-light':'Hard Light','soft-light':'Soft Light',difference:'Difference',exclusion:'Exclusion',lighter:'Add',hue:'Hue',saturation:'Saturation',color:'Color',luminosity:'Luminosity'};
const toolNames={brush:['Brush','B'],eraser:['Eraser','E'],smudge:['Smudge','S'],blur:['Blur','K'],liquify:['Liquify','Q'],bucket:['Fill','G'],gradient:['Gradient','J'],drop:['Eyedropper','I'],select:['Select','M'],lasso:['Lasso','A'],wand:['Magic Wand','W'],move:['Move layer','V'],transform:['Free transform','D'],line:['Line','L'],rect:['Rectangle','R'],circle:['Ellipse','U'],vector:['Vector','N'],text:['Text','T'],panels:['Comic panels','C'],hand:['Pan','H']};
const presets=TipLab.defs;
const isWet=()=>tool==='smudge'||tool==='blur';
const isStroke=()=>tool==='brush'||tool==='eraser'||isWet()||tool==='liquify';
let tool='brush',previousTool='brush',preset='pen',color='#24305b',secondary='#ffffff',hsv=[0,0,0],pressure=true,fingers=true;
const brushes={};for(const key of Object.keys(presets))brushes[key]=TipLab.defaults(key);
brushes.erase={size:45,opacity:1,hardness:1,smoothing:.12};
brushes.smudge={size:70,opacity:.73,hardness:.32,smoothing:.22,pressureMin:.28};
brushes.blur={size:85,opacity:.62,hardness:.22,smoothing:.14,pressureMin:.28};
brushes.liquify={size:135,opacity:.56,mode:'push',hardness:.46};
const brush=()=>brushes[tool==='eraser'?'erase':isWet()||tool==='liquify'?tool:preset];
let shape={size:9,opacity:1,filled:false},tolerance=18,allLayers=false,fillOpacity=1,customId=null;
let P=null,engine,wetEngine,sel=null,clipboard=null,gesture=null,space=false,busy=false,renderFrame=0,bitmap=null;
let undoList=[],redoList=[],historyCost=0,revision=0,explicit=-1,pending=false,savedLabel='Ready',dirty=false;
let zoom=1,offsetX=0,offsetY=0,autoFit=true,saveTimer,saveInFlight=false,saveAgain=false;
const A=()=>P.layers[P.active];
function btn(icon,title,fn,id='',name='',cls='',size=18){
 const b=document.createElement('button');if(id)b.id=id;b.className=cls;b.title=title;b.setAttribute('aria-label',title);
 if(icon)b.innerHTML=ic(icon,size);
 if(name){const span=document.createElement('span');span.textContent=name;b.append(span)}
 if(fn)b.onclick=e=>fn(b,e);return b;
}
function node(t,cls='',text=''){const n=document.createElement(t);n.className=cls;n.textContent=text;return n}
const divider=()=>node('div','vline');
let toastTimer;
function toast(msg,time=2350){clearTimeout(toastTimer);$('notify').textContent=msg;$('notify').hidden=!msg;if(msg)toastTimer=setTimeout(()=>$('notify').hidden=true,time)}
function updateSaveState(){const s=$('status');s.innerHTML=ic(savedLabel==='Autosaved'?'check':'save',14);s.append(savedLabel)}
function canFit(w,h,n){return Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=8192&&h<=8192&&w*h<=16777216&&n>0&&n<=100&&w*h*n<=100000000}
function moreLayer(){return LayerStack.room(1,1)}
function editable(l=A()){return LayerStack.edit(l)}
// Merge only nearby rectangles. A mirrored stroke should not force a repaint
// of the empty span between its arms. Rectangles are half-open pixel ranges.
function addArea(areas,box){
 let {x,y,w,h}=box;
 if(!w||!h)return;
 for(let i=areas.length-1;i>=0;i--){
  const b=areas[i],left=Math.min(x,b.x),top=Math.min(y,b.y);
  const width=Math.max(x+w,b.x+b.w)-left,height=Math.max(y+h,b.y+b.h)-top;
  if(width*height>1.32*(w*h+b.w*b.h)+256)continue;
  x=left;y=top;w=width;h=height;areas.splice(i,1)
 }
 areas.push({x,y,w,h})
}
function usefulAreas(areas,w,h){
 if(!areas||areas.length>32)return null;
 let area=0;for(const b of areas)area+=b.w*b.h;
 return area<w*h*.6?areas:null
}
function compositeProject(p,output=null,area=null){
 if(LayerStack.advanced(p))return StackRenderer.composite(p,output,area);
 const target=output||canvas(p.width,p.height),g=context(target);
 const {x,y,w,h}=area||{x:0,y:0,w:p.width,h:p.height};
 // Draw only source pixels belonging to this damage rectangle. Each
 // compositing group uses full-resolution coordinates, even near the edge.
 const clip=t=>{if(area){t.beginPath();t.rect(x,y,w,h);t.clip()}};
 const draw=(t,c)=>t.drawImage(c,0,0);
 g.save();g.resetTransform();clip(g);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(x,y,w,h);
 if(p.background){g.fillStyle=p.background;g.fillRect(x,y,w,h)}
 for(let i=0;i<p.layers.length;){
   const base=p.layers[i++];let end=i;while(end<p.layers.length&&p.layers[end].clip)end++;
   if(base.visible&&base.opacity>0){
     let src=base.canvas;
     if(end>i){
       if(!bitmap||bitmap.width!==p.width||bitmap.height!==p.height)bitmap=canvas(p.width,p.height);
       const t=context(bitmap);t.save();clip(t);t.clearRect(x,y,w,h);draw(t,base.canvas);
       for(let j=i;j<end;j++){
         const l=p.layers[j];if(!l.visible||!l.opacity)continue;
         t.save();t.globalAlpha=l.opacity;
         if(l.blend==='source-over'){t.globalCompositeOperation='source-atop';draw(t,l.canvas)}
         else{
           const px=t.getImageData(x,y,w,h);
           for(let k=3;k<px.data.length;k+=4)px.data[k]=255;
           t.putImageData(px,x,y);t.globalCompositeOperation=l.blend;draw(t,l.canvas);
           t.globalAlpha=1;t.globalCompositeOperation='destination-in';draw(t,base.canvas);
         }
         t.restore()
       }t.restore();src=bitmap;
     }
     g.globalAlpha=base.opacity;g.globalCompositeOperation=base.blend;draw(g,src)
   }i=end;
 }
 g.restore();return target;
}
globalThis.compositeProject=compositeProject;
let repaint=[],repaintAll=false;
function render(areas=null){
 if(renderFrame)cancelAnimationFrame(renderFrame);
 renderFrame=0;repaint=[];repaintAll=false;
 const list=usefulAreas(areas,P.width,P.height),view=ArtTools.project(Workshop.projected(P));
 if(list){for(const b of list)compositeProject(view,surface,b)}
 else compositeProject(view,surface);
 LayerMasks.display(view);ArtUI.draw()
}
function flushPaint(){
 if(renderFrame||repaintAll||repaint.length)render(repaintAll?null:repaint)
}
function paintSoon(area){
 if(!area)repaintAll=true;
 else if(!repaintAll){addArea(repaint,area);if(repaint.length>32)repaintAll=true}
 if(!renderFrame)renderFrame=requestAnimationFrame(flushPaint)
}
function strokeDamage(gesture,box){
 let area=box;
 if(gesture.sel){
  const s=gesture.sel,x=Math.max(box.x,s.x),y=Math.max(box.y,s.y);
  const w=Math.min(box.x+box.w,s.x+s.w)-x,h=Math.min(box.y+box.h,s.y+s.h)-y;
  if(w<=0||h<=0)return;
  area={x,y,w,h}
 }
 paintSoon(area);
 if(P.film?.pending?.areas)addArea(P.film.pending.areas,area)
}
function place(){
 const w=P.width*zoom,h=P.height*zoom;
 Object.assign(paper.style,{width:w+'px',height:h+'px',left:offsetX+'px',top:offsetY+'px'});
 surface.style.imageRendering=zoom>=4?'pixelated':'auto';
 if(LayerMasks.shown)LayerMasks.shown.style.imageRendering=surface.style.imageRendering;
 $('zoomNum').textContent=(zoom<.1?(zoom*100).toFixed(1):Math.round(zoom*100))+'%';
 drawSelection();drawRuler()
}
function fit(){
 if(!P)return;autoFit=true;
 const W=stage.clientWidth,H=stage.clientHeight,small=W<570||H<660,focus=document.body.classList.contains('focus');
 const top=focus?17:(small?72:H<780?85:93),bottom=focus?55:(small?65:H<780?78:86);
 const side=small?16:Math.min(62,Math.round(.053*W));
 zoom=Math.max(.01,Math.min((W-2*side)/P.width,(H-top-bottom)/P.height,8));
 offsetX=(W-P.width*zoom)/2;offsetY=top+(H-top-bottom-P.height*zoom)/2;place()
}
function zoomAt(z,x=stage.clientWidth/2,y=stage.clientHeight/2){
 autoFit=false;z=clamp(z,.01,48);offsetX=x+(offsetX-x)*z/zoom;offsetY=y+(offsetY-y)*z/zoom;zoom=z;place()
}
function drawSelection(){Marquee.draw();Workshop.place()}
function selectRect(r){Marquee.forget();sel=r;drawSelection();if(Marquee.active(tool)||tool==='move')options()}
function clipCtx(g){if(sel){g.beginPath();g.rect(sel.x,sel.y,sel.w,sel.h);g.clip()}}
function full(){return {x:0,y:0,w:P.width,h:P.height}}
function markChanged(){
 dirty=true;revision++;savedLabel='Saving…';updateSaveState();clearTimeout(saveTimer);saveTimer=setTimeout(autosave,900);
}
async function autosave(){
 if(!P)return;
 if(gesture||pending){clearTimeout(saveTimer);saveTimer=setTimeout(autosave,800);return}
 if(saveInFlight){saveAgain=true;return}saveInFlight=true;const rev=revision;
 try{await StudioFiles.saveLocal(P,true);if(revision===rev)savedLabel='Autosaved'}
 catch(e){if(revision===rev)savedLabel='Save to file';if(!autosave.warned){toast('Browser autosave unavailable. Use Save to keep a project file.',4300);autosave.warned=true}}
 finally{saveInFlight=false;updateSaveState();if(saveAgain){saveAgain=false;autosave()}}
}
function historyButtons(){$('undo').disabled=!undoList.length;$('redo').disabled=!redoList.length}
function recordAction(id,areas=null){
 const f=P.film;if(!f?.recording||f.pending)return;
 flushPaint();f.capture(surface,id,true,165,areas)
}
function pushEdit(action){
 if(action.pixels)invalidateLayer(action.pixels);
 historyCost+=action.cost||0;undoList.push(action);redoList=[];
 while((undoList.length>80||historyCost>152*1024*1024)&&undoList.length>1)historyCost-=undoList.shift().cost||0;
 historyButtons();markChanged()
}
function snapshot(){return {...P,layers:P.layers.map(l=>({...l}))}}
function remember(before,cost=0){
 let stored=before;
 pushEdit({cost,swap(){const t=snapshot();P=stored;P.ruler=t.ruler;P.film=t.film;stored=t}})
}
function structure(fn,cost=0){
 if(gesture||busy)return;const prev=snapshot();fn();remember(prev,cost);updateUI();
 recordAction(prev.width!==P.width||prev.height!==P.height?'resize':'layer')
}
function rememberPixels(before,bounds,index=P.active,limited=false,kind=tool,selectionSwap=null){
 const c=LayerStack.pixels(P,index),maskEdit=!!P.layers[index].mask&&P.layers[index].mask===c;let rc=bounds||full();
 if(maskEdit)LayerMasks.normalize(c,rc);
 if(limited&&sel){
   const x=Math.max(sel.x,rc.x),y=Math.max(sel.y,rc.y);
   rc={x,y,w:Math.min(sel.x+sel.w,rc.x+rc.w)-x,h:Math.min(sel.y+sel.h,rc.y+rc.h)-y};
   if(rc.w<=0||rc.h<=0)return;
 }
 const x=clamp(Math.floor(rc.x)-1,0,c.width),y=clamp(Math.floor(rc.y)-1,0,c.height);
 const w=Math.ceil(Math.min(c.width,rc.x+rc.w+1))-x,h=Math.ceil(Math.min(c.height,rc.y+rc.h+1))-y;
 if(w<=0||h<=0)return;
 // Ignore strokes blocked by alpha lock, selections, or already identical pixels.
 // Read small tiles so the test stops at the first changed pixel.
 if(limited||w*h<=65536){
   let changed=false;
   for(let j=0;j<h&&!changed;j+=192)for(let i=0;i<w&&!changed;i+=192){
     const region=[x+i,y+j,Math.min(w-i,192),Math.min(h-j,192)];
     const a=new Uint32Array(context(before).getImageData(...region).data.buffer);
     const b=new Uint32Array(context(c).getImageData(...region).data.buffer);
     for(let k=0;k<a.length;k++)if(a[k]!==b[k]){changed=true;break}
   }
   if(!changed)return
 }
 const q=canvas(w,h),u=context(q);u.drawImage(before,x,y,w,h,0,0,w,h);
 const areas=[{x,y,w,h}];
 pushEdit({kind,cost:w*h*4+(selectionSwap?.cost||0),areas,pixels:c,swap(){
    if(selectionSwap)selectionSwap.swap();
    const t=canvas(w,h),g=context(c);context(t).drawImage(c,x,y,w,h,0,0,w,h);
    g.clearRect(x,y,w,h);g.drawImage(q,x,y);u.clearRect(0,0,w,h);u.drawImage(t,0,0);P.active=index;P.editMask=maskEdit;
 }});paintSoon(areas[0]);refreshThumb(index);recordAction(kind,areas);return true
}
// Store a tight bounding box for each changed tile. Very thin marks no
// longer consume a full 128 x 128 undo tile for every cell they cross.
function recordStroke(g){
 const engine=g.engine,ctx=g.ctx,idx=P.active,maskEdit=LayerStack.isMask(),patches=[];let cost=0;
 for(const key of engine.touched){
   const part=engine.base.tiles.get(key);if(!part)continue;
   const {x,y,img}=part,w=img.width,h=img.height;
   if(maskEdit)LayerMasks.normalize(ctx.canvas,{x,y,w,h});
   const a=new Uint32Array(img.data.buffer),b=new Uint32Array(ctx.getImageData(x,y,w,h).data.buffer);
   let left=w,top=h,right=0,bottom=0;
   for(let j=0,p=0;j<h;j++,p+=w){
     let l=0;while(l<w&&a[p+l]===b[p+l])l++;if(l===w)continue;
     let r=w;while(r>l+1&&a[p+r-1]===b[p+r-1])r--;
     top=Math.min(top,j);bottom=j+1;left=Math.min(l,left);right=Math.max(r,right)
   }
   if(top===h)continue;
   const tw=right-left,th=bottom-top;
   if(tw*th>w*h*.80){patches.push(part);cost+=w*h*4;continue}
   const exact=new ImageData(tw,th),d=new Uint32Array(exact.data.buffer);
   for(let j=0,p=top*w+left;j<th;j++,p+=w)d.set(a.subarray(p,p+tw),j*tw);
   patches.push({x:x+left,y:y+top,img:exact});cost+=tw*th*4
 }
 engine.base.clear();
 if(!cost)return false;
 const areas=[];for(const q of patches)addArea(areas,{x:q.x,y:q.y,w:q.img.width,h:q.img.height});
 pushEdit({cost,kind:g.kind,areas,pixels:ctx.canvas,swap(){
   for(const patch of patches){
     const {x,y,img}=patch;patch.img=ctx.getImageData(x,y,img.width,img.height);ctx.putImageData(img,x,y)
   }P.active=idx;P.editMask=maskEdit
 }});
 refreshThumb(idx);return true
}
function travel(back){
 if(gesture||busy)return;const source=back?undoList:redoList,dest=back?redoList:undoList;
 if(!source.length)return;const a=source.pop();a.swap();if(a.pixels)invalidateLayer(a.pixels);dest.push(a);historyCost+=(back?-1:1)*(a.cost||0);
 LayerStack.showParents();Marquee.forget();historyButtons();markChanged();updateUI(a.areas);if(Marquee.active(tool)||['move','vector','panels','text'].includes(tool))options();scrollActive();recordAction(back?'undo':'redo',a.areas)
}
function initSurface(){
 Marquee.forget();sel=null;surface.width=P.width;surface.height=P.height;engine=new InkEngine(P.width,P.height);wetEngine=null;bitmap=null;fit()
}
function updateUI(areas=null){
 if(P.width!==surface.width||P.height!==surface.height)initSurface();
 P.active=clamp(P.active,0,P.layers.length-1);P.layers[0].clip=false;if(!A().mask)P.editMask=false;
 $('docName').textContent=P.name;document.title=P.name+' • Soratelier';
 $('dimensions').textContent=P.width+' × '+P.height+' px';
 render(areas);layersUI();drawSelection();historyButtons();drawRuler()
}
function useProject(p,fresh=false){
 if(Perspective.editing)Perspective.endEdit(false);ArtTools.state.chain=-1;
 stopPlacing();if(P)LayerMasks.showOnly(false);StudioFiles.releaseCache();StackRenderer.release();p.ruler=Rulers.normal(p.ruler);p.film=p.film||new Reel.Track(p.width,p.height);
 clearTimeout(saveTimer);P=p;P.active=clamp(p.active??p.layers.length-1,0,p.layers.length-1);
 undoList=[];redoList=[];historyCost=0;revision++;dirty=false;savedLabel=fresh?'Ready':'Autosaved';
 LayerStack.showParents();initSurface();updateUI();setTool('brush');updateSaveState();scrollActive();closeSide();
 P.film.init(surface,p.sample?p:null);delete P.sample;
 if(p.warnings?.length)message('Import notes',p.warnings.join('\n\n'));
 if(fresh){markChanged();dirty=false}
}
function demoProject(){
 const d=makeDemo();d.layers=d.layers.map(l=>Object.assign(layer(l.name,l.canvas),l));
 d.layers.push(layer('Paint here',canvas(d.width,d.height)));return {...d,name:'Cape Solace',active:d.layers.length-1,background:'#ffffff',sample:true}
}
