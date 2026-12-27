const touches=new Map();
function coordinates(e,box=stage.getBoundingClientRect()){
 const sx=e.clientX-box.left,sy=e.clientY-box.top;
 return {x:(sx-offsetX)/zoom,y:(sy-offsetY)/zoom,sx,sy,t:e.timeStamp,pen:e.pointerType==='pen',touch:e.pointerType==='touch',p:e.pointerType==='pen'?e.pressure:1}
}
function inside(p){return p.x>=0&&p.x<P.width&&p.y>=0&&p.y<P.height}
function pointerIcon(){
 $('cursor').style.display='none';
 $('ghosts').replaceChildren();
 stage.style.cursor=gesture?.type==='pan'?'grabbing':placing?'crosshair':space||tool==='hand'?'grab':tool==='text'?'text':tool==='move'?'move':'crosshair'
}
function cursorAt(e,pt){
 const c=$('cursor');
 if(!placing&&!Perspective.editing&&!space&&!e.altKey&&e.pointerType!=='touch'&&isStroke()&&(gesture?.type==='paint'||!gesture)&&inside(pt)&&!e.target.closest('.floating')){
   const d=clamp(zoom*brush().size,3,2000);Object.assign(c.style,{display:'block',width:d+'px',height:d+'px',left:pt.sx+'px',top:pt.sy+'px'});
   c.classList.toggle('square',tool==='brush'&&preset==='pixel');$('ghosts').classList.toggle('square',c.classList.contains('square'));
   stage.style.cursor=d<6?'crosshair':'none';showCopies(pt,d)
 }else pointerIcon()
}
function rangeRect(a,b){
 const x=clamp(Math.floor(Math.min(a.x,b.x)),0,P.width),y=clamp(Math.floor(Math.min(a.y,b.y)),0,P.height);
 const w=clamp(Math.ceil(Math.max(a.x,b.x)),0,P.width)-x,h=clamp(Math.ceil(Math.max(a.y,b.y)),0,P.height)-y;
 return w&&h?{x,y,w,h}:null
}
function samplePoint(p){
 if(!inside(p))return;
 if(LayerStack.isMask()){
   const d=context(A().mask).getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data;
   LayerMasks.setShade(LayerMasks.luminance(d,0));return
 }
 const [r,g,b,a]=context(surface).getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data;
 if(a)setColor(RGBhex(r,g,b));else toast('That pixel is transparent.')
}
function touchPair(){const [a,b]=[...touches.values()];return {x:(a.sx+b.sx)/2,y:(a.sy+b.sy)/2,d:Math.max(1,Math.hypot(a.sx-b.sx,a.sy-b.sy))}}
function startPointer(e){
 if(Workshop.current){Workshop.down(e);return}
 if(busy||!P||e.target.closest('.floating')||dialog.open||$('replay').open||e.button===2&&e.pointerType!=='pen')return;
 if(gesture&&e.pointerType!=='touch')return;
 if(e.pointerType==='touch'&&gesture?.pen)return;
 e.preventDefault();if(document.activeElement?.blur)document.activeElement.blur();if(e.pointerType!=='touch')stage.setPointerCapture(e.pointerId);
 const a=coordinates(e);
 if(e.pointerType==='touch'){
   touches.set(e.pointerId,a);
   if(touches.size>=2){
    stopGesture(true);
    const pair=touchPair();gesture={type:'pinch',pair,z:zoom,x:offsetX,y:offsetY};return
   }
 }
 const pan=space||e.button===1||(!placing&&(tool==='hand'||e.pointerType==='touch'&&!fingers));
 const t=pan?'pan':(e.altKey&&!Marquee.active(tool)||tool==='drop'||e.button===2)?'sample':tool;
 const g={id:e.pointerId,pen:a.pen,start:a,type:t,sel,ox:offsetX,oy:offsetY};
 if(t==='pan'){gesture=g;pointerIcon();return}
 if(placing){g.type='origin';g.ruler=P.ruler;gesture=g;setOrigin(a);return}
 if(Perspective.down(g,a)||ArtTools.down(g,a,e))return;
 if(!inside(a)&&!['select','move'].includes(t))return;
 if(Marquee.active(t)){Marquee.start(g,a,e);return}
 if(t==='sample'){gesture=g;samplePoint(a);return}
 if(!editable())return;
 if((t==='brush'&&e.button!==5)||t==='line')Perspective.start(g,e);
 g.c=LayerStack.pixels();g.ctx=context(g.c);
 if(isStroke()){
   const erase=t==='eraser'||e.button===5;
   if(LayerStack.alphaLocked()&&erase){toast('Turn off Alpha Lock to erase.');return}
   g.type='paint';g.kind=erase?'eraser':t;g.ctx.save();clipCtx(g.ctx);
   if(isWet()&&!erase&&!wetEngine)wetEngine=new WetEngine(P.width,P.height);
   g.engine=t==='liquify'&&!erase?new WarpBrush(P.width,P.height):isWet()&&!erase?wetEngine:engine;
   gesture=g;P.film.begin(true);
   g.engine.begin(g.ctx,{onDirty:box=>strokeDamage(g,box),...(erase?brushes.erase:brush()),color:LayerMasks.ink(),preset,pressure,alphaLock:LayerStack.alphaLocked(),
     tool:g.kind,arms:Rulers.transforms(P.ruler,P.width,P.height),selection:sel},a);
   if(!g.engine.active){gesture=null;P.film.end(surface,g.kind,false);g.ctx.restore()}
   return
 }
 if(t==='move'&&LayerStack.alphaLocked()){toast('Turn off Alpha Lock to move pixels.');return}
 g.before=copyCanvas(g.c);
 if(t==='bucket'){
   render();const bounds=SmartFill.fill(g.ctx,Math.floor(a.x),Math.floor(a.y),{color:LayerMasks.ink(),opacity:fillOpacity,tolerance,alphaLock:LayerStack.alphaLocked(),selection:sel,reference:allLayers?surface:null});
   if(bounds)rememberPixels(g.before,bounds);return
 }
 gesture=g
}
function previewEdit(g,p,shift){
 const ctx=g.ctx;ctx.save();ctx.clearRect(0,0,P.width,P.height);
 if(g.type==='move'){
  const dx=Math.round(p.x-g.start.x),dy=Math.round(p.y-g.start.y);
  if(g.sel){
    const r=g.sel;
    if(!g.piece){g.piece=Marquee.extract(g.before,r);g.back=copyCanvas(g.before);Marquee.erase(g.back,r)}
    ctx.drawImage(g.back,0,0);ctx.drawImage(g.piece,r.x+dx,r.y+dy);
    sel=Marquee.offset(r,dx,dy);drawSelection()
  }else ctx.drawImage(g.before,dx,dy);
  g.bounds=dx||dy?full():null
 }else{
   ctx.drawImage(g.before,0,0);clipCtx(ctx);g.bounds=drawRepeatedShape(ctx,g.start,p,{...shape,tool:g.type,color:LayerMasks.ink(),secondary:LayerMasks.other(),shift,alphaLock:LayerStack.alphaLocked()});
   Marquee.constrain(ctx,g.before,g.sel,g.bounds)
 }
 ctx.restore();paintSoon()
}
function updatePointer(e){
 if(Workshop.current){Workshop.move(e);return}
 let box=stage.getBoundingClientRect(),p=coordinates(e,box),g=gesture;cursorAt(e,p);
 if(touches.has(e.pointerId))touches.set(e.pointerId,p);
 if(!g)return;
 if(g.type==='pinch'){
   if(touches.size<2)return;
   const q=touchPair();zoom=clamp(g.z*q.d/g.pair.d,.01,48);offsetX=q.x-(g.pair.x-g.x)*zoom/g.z;offsetY=q.y-(g.pair.y-g.y)*zoom/g.z;autoFit=false;place();return
 }
 if(g.id!==e.pointerId)return;
 if(g.type==='art'){
   const pts=(g.action==='pencil'||g.action==='erase')&&e.getCoalescedEvents?.();
   if(pts?.length)for(const v of pts)ArtTools.move(g,coordinates(v,box),v);
   else ArtTools.move(g,p,e);
   return
 }
 if(g.type==='vanish'){Perspective.drag(g,p);return}
 if(g.snap&&g.type!=='paint')p=Perspective.project(g,p);
 switch(g.type){
   case 'origin':setOrigin(p);break;
   case 'pan':autoFit=false;offsetX=g.ox+p.sx-g.start.sx;offsetY=g.oy+p.sy-g.start.sy;place();break;
   case 'sample':samplePoint(p);break;
   case 'select':sel=rangeRect(g.start,p);drawSelection();break;
   case 'lasso':{
     const pts=e.getCoalescedEvents?.();
     if(pts?.length)for(const v of pts)Marquee.extend(g,coordinates(v,box));
     else Marquee.extend(g,p);
     drawSelection();break
   }
   case 'paint':{
     // High-rate tablets can provide several pressure samples in one event.
     // Keep every sample, but submit overlapping paint once per short batch.
     const pts=e.getCoalescedEvents?.();
     if(pts?.length){
       let first=null;
       for(let i=0;i<pts.length;i++){
         const q=Perspective.project(g,coordinates(pts[i],box));if(!first)first=q;
         const later=i+1<pts.length&&(i&7)!==7&&Math.abs(q.x-first.x)+Math.abs(q.y-first.y)<48;
         g.engine.move(q,later);if(!later)first=null
       }
     }else g.engine.move(Perspective.project(g,p));
     P.film.stroke(g.kind,p);break
   }
   default:previewEdit(g,p,!g.snap&&e.shiftKey)
 }
}
function stopGesture(cancel,e){
 const g=gesture;if(!g)return;gesture=null;pointerIcon();
 let p=e?coordinates(e):null;
 if(g.type==='art'){ArtTools.finish(g,p,cancel,e);return}
 if(g.type==='vanish'){Perspective.drag(g,p||g.start,cancel);return}
 if(g.snap){p=Perspective.project(g,p,true);Perspective.clean()}
 if(g.type==='origin'){
   if(cancel)P.ruler=g.ruler;else{if(p)setOrigin(p);markChanged()}
   stopPlacing();drawRuler()
 }else if(g.type==='paint'){
   if(cancel)g.engine.cancel();else g.engine.end(p);
   g.ctx.restore();
   const changed=!cancel&&g.engine.bounds&&recordStroke(g);
   if(cancel)paintSoon();
   flushPaint();P.film.end(surface,g.kind,!!changed);
   if(!changed&&!cancel&&g.kind==='liquify')toast('Liquify moves existing paint. Drag on a painted layer or use Copy visible.',3200);
   else if(!changed&&!cancel&&isWet())toast('No change. Smudge and Blur work on paint in the selected layer.',2900)
 }else if(Marquee.active(g.type))Marquee.finish(g,p,cancel);
 else if(g.type==='sample'){if(!cancel&&tool==='drop')setTool(previousTool)}
 else if(g.before){
   if(cancel){g.ctx.clearRect(0,0,P.width,P.height);g.ctx.drawImage(g.before,0,0);sel=g.sel;drawSelection()}
   else{if(p)previewEdit(g,p,!g.snap&&e.shiftKey);if(g.bounds)rememberPixels(g.before,g.bounds,P.active,g.type!=='move',g.type,g.type==='move'&&g.sel?selectionHistory(g.sel,sel):null)}
 }
 if(g.before&&cancel)paintSoon()
}
function release(e,bad){
 if(Workshop.current){Workshop.release(e,bad);return}
 touches.delete(e.pointerId);
 if(gesture?.type==='pinch'){
   if(touches.size===0)gesture=null;return
 }
 if(gesture?.id===e.pointerId)stopGesture(bad,e)
}
function setupInput(){
 Touch.setup();
 stage.onpointerleave=()=>{$('cursor').style.display='none';$('ghosts').replaceChildren()};
 stage.oncontextmenu=e=>e.preventDefault();
 stage.addEventListener('wheel',e=>{if(!P||e.target.closest('.floating'))return;e.preventDefault();if(gesture||Workshop.dragging())return;const p=coordinates(e);zoomAt(zoom*Math.exp(-clamp(e.deltaY,-180,180)*.0024),p.sx,p.sy);if(!Workshop.current)cursorAt(e,coordinates(e))},{passive:false});
 document.addEventListener('keydown',e=>{
   const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
   if(Appearance.shortcut(e,k,ctrl))return;
   if(busy||dialog.open||$('replay').open)return;
   if(Gallery.visible()){
    if(Gallery.opening)return;
    if(k==='escape'){if(!pop.hidden)closePop();else Gallery.resume()}
    else if(ctrl&&k==='n'){e.preventDefault();showNew()}
    else if(ctrl&&k==='o'){e.preventDefault();if(e.shiftKey)Gallery.resume();else Device.pick('open')}
    return
   }
   if(!P)return;
   if(Workshop.current){Workshop.key(e,k,ctrl);return}
   if(!gesture&&Perspective.editing&&(['escape','enter'].includes(k)||ctrl&&k==='z')){e.preventDefault();Perspective.endEdit(k==='enter');return}
   if(!gesture&&!(k==='escape'&&(document.body.classList.contains('focus')||$('inspector').classList.contains('open')||placing))&&ArtTools.key(e,k,ctrl)){e.preventDefault();return}
   if(e.key==='Escape'){
     if(gesture){stopGesture(true);touches.clear()}else if(placing)stopPlacing();else if(!pop.hidden)closePop();else if($('inspector').classList.contains('open'))closeSide();else if(document.body.classList.contains('focus'))focusMode();else if(tool==='drop')setTool(previousTool);else selectRect(null);return
   }
   if(e.target.matches('textarea,select,input:not([type=range])'))return;
   if(gesture){if(ctrl)e.preventDefault();return}
   if(ctrl&&e.altKey&&!e.shiftKey&&k==='c'){e.preventDefault();closePop();if(!e.repeat)Reframe.open();return}
   if(ctrl&&e.shiftKey&&!e.altKey&&['f','k'].includes(k)){
     e.preventDefault();closePop();if(!e.repeat)({f:ColorStudio.effects,k:StudioKit.open})[k]();return
   }
   if(ctrl){
    const map={g:e.shiftKey?ungroup:groupActive,t:()=>Workshop.start('transform'),i:e.shiftKey?Marquee.invert:null,z:()=>travel(!e.shiftKey),y:()=>travel(false),s:()=>save(e.shiftKey?'png':'sora',e.altKey),o:e.shiftKey?Gallery.home:()=>Device.pick('open'),r:Reference.menu,n:()=>e.shiftKey?addLayer():guard(()=>showNew()),j:duplicate,e:merge,d:()=>selectRect(null),a:()=>selectRect(full()),c:()=>copyPixels(false),x:()=>copyPixels(true),v:pastePixels};
    if(map[k]){e.preventDefault();closePop();map[k]()}return
   }
   if(Frames.has()&&!Perspective.editing){
    const action=e.altKey?({n:Frames.blank,d:Frames.duplicate})[k]:({',':()=>Frames.step(-1),'.':()=>Frames.step(1),f9:Frames.preview})[k];
    if(action){e.preventDefault();closePop();if(!e.repeat||k===','||k==='.')action();return}
   }
   if(k===' '){e.preventDefault();space=true;pointerIcon();return}
   if(e.altKey)return;
   if(k==='o'){e.preventDefault();Perspective.menuAt();return}
   if(k==='y'){e.preventDefault();symmetryMenu($('symmetry'));return}
   if(k==='p'){e.preventDefault();openReplay();return}
   if(k==='f'){e.preventDefault();Workshop.start('filters');return}
   const chosen=Object.keys(toolNames).find(t=>toolNames[t][1].toLowerCase()===k);
   if(chosen){setTool(chosen);return}
   if(k==='['||k===']'){
    if(!isStroke())return;
    const s=brush(),d=Math.max(1,Math.round(s.size/10));s.size=clamp(s.size+(k==='['?-d:d),tool==='liquify'?6:isWet()?2:1,tool==='liquify'?600:350);$('brushSize').sync(s.size);return
   }
   const commands={'0':fit,'1':()=>zoomAt(1),'+':()=>zoomAt(zoom*1.25),'=':()=>zoomAt(zoom*1.25),'-':()=>zoomAt(zoom/1.25),delete:clearPixels,x:swap,'?':help,tab:focusMode};
   if(commands[k]){e.preventDefault();commands[k]()}
 });
 window.addEventListener('keyup',e=>{if(e.key===' '){space=false;pointerIcon()}});
 window.addEventListener('blur',()=>{space=false;if(!P)return;touches.clear();stopGesture(false);Workshop.interrupt();pointerIcon()});
 window.addEventListener('resize',()=>{if(!P)return;if(innerWidth>850)closeSide();closePop();if(autoFit)fit();else{drawSelection();drawRuler()}});
 if(!Device.desktop)window.addEventListener('beforeunload',e=>{if(gesture||dirty&&savedLabel!=='Autosaved'){e.preventDefault();e.returnValue=''}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty&&savedLabel==='Saving…'){clearTimeout(saveTimer);autosave()}})
}
async function boot(){
 headerUI();initTools();setupLayers();setupColor();Appearance.mount();setupInput();
 Desk.init();Frames.init();Reference.init();Pigment.init();
 await Gallery.init();
 $('loading').hidden=true;requestAnimationFrame(fit);if(Device.desktop)connectDesktop();setTimeout(warmPreviews,450)
}
boot().catch(e=>{$('loading').textContent='Could not start the studio. '+e.message;console.error(e)})
