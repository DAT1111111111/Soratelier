/* Animation frames are normal, full-resolution top-level layers or folders.
   The native manifest stores timing as an optional extension. Old readers
   still display the selected frame and expose all of the source layers. */
const Frames=(()=>{
 const defaults=()=>({fps:12,mode:'loop',onion:true,tint:25});
 const entries=(p=P)=>p?.layers.filter(l=>!!l.hold)||[];
 const has=(p=P)=>!!p?.layers.some(l=>l.hold);
 const free=()=>!!P&&!gesture&&!busy&&!pending&&!dialog.open&&!$('replay').open&&!Workshop.current&&!Perspective.editing;
 const number=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 function pack(p){
  const frames=[];
  p.layers.forEach((l,i)=>{if(l.hold)frames.push(l.delayMs?[i,l.hold,l.delayMs]:[i,l.hold])});
  return frames.length?{...(p.motion||defaults()),frames}:null
 }
 function restore(p,m){
  if(!m||!number(m.fps,1,30)||!['loop','once','bounce'].includes(m.mode)||typeof m.onion!=='boolean'||
     !number(m.tint,5,60)||!Array.isArray(m.frames)||!number(m.frames.length,1,p.layers.length))return false;
  let prev=-1,visible=0;
  for(const pair of m.frames){
   if(!Array.isArray(pair)||!(pair.length===2||pair.length===3&&number(pair[2],20,655350))||!number(pair[0],prev+1,p.layers.length-1)||!number(pair[1],1,60))return false;
   const l=p.layers[pair[0]];
   if(l.depth||l.clip||p.layers.slice(pair[0]+1).find(a=>!a.depth)?.clip)return false;
   if(l.visible&&++visible>1)return false;
   prev=pair[0]
  }
  p.motion={fps:m.fps,mode:m.mode,onion:m.onion,tint:m.tint};
  for(const [i,k,delay] of m.frames){p.layers[i].hold=k;if(delay)p.layers[i].delayMs=delay}
  return true
 }
 function parent(index){
  const l=P.layers[index];if(!l)return null;
  if(!l.depth)return l;
  let n=LayerStack.tree().nodes[index];while(n.parent.l)n=n.parent;
  return n.l
 }
 function visible(){return P?.layers.find(l=>l.hold&&l.visible)}
 function present(l){
  if(!l?.hold)return false;
  let changed=false;
  for(const a of P.layers)if(a.hold&&a.visible!==(a===l)){a.visible=a===l;changed=true}
  return changed
 }
 function sync(follow=false){
  if(!P||!has()){if(P)delete P.motion;return}
  P.motion??=defaults();
  const target=parent(P.active),live=entries().filter(l=>l.visible);
  if(!live.length)present(target?.hold?target:entries()[0]);
  else if(follow&&target?.hold)present(target);
  else if(live.length>1)present(target?.hold?target:live[0])
 }
 function select(i){
  if(!free())return;
  const l=parent(i);if(!l?.hold||l.visible)return;
  present(l);render();markChanged();return true
 }
 function order(p=P){
  const frames=entries(p),list=frames.map((l,i)=>({l,i}));
  if(p.motion.mode==='bounce'&&list.length>2)list.push(...list.slice(1,-1).reverse());
  let units=0,exact=0;
  const times=[0],sequence=[];
  for(const {l,i} of list){
   if(l.delayMs)exact+=l.delayMs;else units+=l.hold;
   const time=exact+Math.round(1000*units/p.motion.fps);
   sequence.push({l,index:i,ms:time-times.at(-1)});times.push(time)
  }
  return {sequence,times,total:times.at(-1),frames}
 }
 function frameImage(p,l,dest){
  const layers=p.layers.map(a=>a.hold?{...a,visible:a===l}:a);
  return compositeProject({...p,layers},dest)
 }
 function track(p,maxSize,even=false){
  const {sequence,times}=order(p),s=Math.min(1,maxSize/Math.max(p.width,p.height));
  const size=d=>even?Math.max(2,2*Math.round(d*s/2)):Math.max(1,Math.round(d*s));
  const w=size(p.width),h=size(p.height),full=canvas(p.width,p.height);
  const small=full.width===w&&full.height===h?full:canvas(w,h);
  const g=context(small);g.imageSmoothingQuality='high';
  function draw(i){
   frameImage(p,sequence[i].l,full);
   if(small!==full){g.clearRect(0,0,w,h);g.drawImage(full,0,0,w,h)}
   return small
  }
  const reader=()=>({seek(i){draw(i);return g.getImageData(0,0,w,h)}});
  return {w,h,frames:sequence,times,draw,reader,loop:p.motion.mode!=='once',alpha:!p.background,dispose(){full.width=small.width=1}}
 }
 let strip,bar,onion,play,opener,shown=true,redraw=0;
 const miniCache=new WeakMap();
 function invalidate(c){miniCache.delete(c)}
 function thumbSource(l){
  if(!l.folder&&!l.mask&&!LayerFX.active(l))return l.canvas;
  return LayerStack.isolated(LayerStack.tree().nodes[P.layers.indexOf(l)])
 }
 function mini(l,c){
  const cached=!l.folder&&!l.mask&&!LayerFX.active(l)&&miniCache.get(l.canvas);
  if(cached&&cached!==c){const g=context(c);g.clearRect(0,0,c.width,c.height);g.drawImage(cached,0,0);return}
  const src=thumbSource(l),r=Math.min(c.width/src.width,c.height/src.height),w=src.width*r,h=src.height*r;
  const g=context(c);g.clearRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';
  g.drawImage(src,(c.width-w)/2,(c.height-h)/2,w,h);
  if(src!==l.canvas)src.width=1;else miniCache.set(src,c)
 }
 function refresh(i){
  if(!P?.motion||!shown||!strip?.childElementCount)return;
  const cel=parent(i);
  if(!cel?.hold)return;
  const c=strip.querySelector('[data-layer="'+P.layers.indexOf(cel)+'"] canvas');
  if(!c||redraw)return;
  redraw=requestAnimationFrame(()=>{redraw=0;if(c.isConnected&&P?.layers.includes(cel))mini(cel,c)})
 }
 function ghosts(){
  if(!onion)return;
  const frames=entries(),cur=frames.findIndex(l=>l.visible);
  const show=shown&&cur!==-1&&frames.length>1&&P.motion.onion&&parent(P.active)===frames[cur]&&!LayerStack.isMask();
  onion.hidden=!show;
  if(!show){onion.width=onion.height=1;return}
  const z=Math.min(1,1100/Math.max(P.width,P.height));
  const w=onion.width=Math.max(1,Math.round(P.width*z)),h=onion.height=Math.max(1,Math.round(P.height*z));
  const dest=context(onion),overlay=canvas(w,h),g=context(overlay);
  for(const [i,tint] of [[cur-1,'#e14e72'],[cur+1,'#008bbb']]){
   if(i<0||i===frames.length)continue;
   const src=thumbSource(frames[i]);
   g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);g.drawImage(src,0,0,w,h);
   if(src!==frames[i].canvas)src.width=1;
   g.globalCompositeOperation='source-atop';g.globalAlpha=.82;g.fillStyle=tint;g.fillRect(0,0,w,h);g.globalAlpha=1;
   dest.globalAlpha=P.motion.tint/100*frames[i].opacity;dest.drawImage(overlay,0,0)
  }
  overlay.width=1
 }
 function stop(){
  if(redraw)cancelAnimationFrame(redraw);
  redraw=0;
  if(bar){bar.hidden=true;opener.hidden=true;strip.replaceChildren();onion.hidden=true;onion.width=onion.height=1}
  document.body.classList.remove('animating');shown=true
 }
 function update(){
  if(!bar||!P)return;
  if(redraw)cancelAnimationFrame(redraw);redraw=0;
  const list=entries(),on=list.length>0;
  document.body.classList.toggle('animating',on&&shown);
  opener.hidden=!on||shown;bar.hidden=!on||!shown;
  const old=strip.scrollLeft;strip.replaceChildren();
  if(!on||!shown){ghosts();return}
  const n=list.indexOf(visible()),v=order();
  $('celSpeed').textContent=list.some(l=>l.delayMs)?'GIF':P.motion.fps+' fps';
  $('celReadout').textContent=(n<0?'—':String(n+1))+' / '+list.length;
  $('celReadout').title=(v.total/1000).toFixed(2)+' s';
  const hint=$('celTint');hint.setAttribute('aria-pressed',String(P.motion.onion));hint.classList.toggle('active',P.motion.onion);
  let focus=null;
  for(let j=0;j<list.length;j++){
   const l=list[j],i=P.layers.indexOf(l),current=j===n;
   const b=btn('','Frame '+(j+1)+' · '+l.name,()=>{if(l===visible()&&parent(P.active)===l)settings();else go(l)},'cell-'+j,'','celThumb');
   b.dataset.layer=i;b.setAttribute('aria-pressed',String(current));
   const c=canvas(112,78);mini(l,c);
   b.append(c,node('b','',String(j+1)));
   if(l.hold>1&&!l.delayMs)b.append(node('small','','×'+l.hold));
   strip.append(b);if(current)focus=b
  }
  strip.scrollLeft=old;
  if(focus){
   const x=focus.offsetLeft,right=x+focus.offsetWidth;
   if(x<strip.scrollLeft||right>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=Math.max(0,x-(strip.clientWidth-focus.offsetWidth)/2)
  }
  ghosts()
 }
 function go(l){
  if(!free()||!P.layers.includes(l))return;
  closeSide();closePop();stopPlacing();LayerMasks.showOnly(false);Marquee.forget();sel=null;
  present(l);P.active=P.layers.indexOf(l);P.editMask=false;
  if(l.folder){
   const n=LayerStack.tree().nodes[P.active];
   const target=LayerStack.descendants(n).reverse().find(t=>!t.kids&&!t.l.drawing&&LayerStack.accessible(t.l));
   if(target){P.active=target.i;LayerStack.showParents()}
  }
  markChanged();updateUI();scrollActive();options();pointerIcon()
 }
 function step(dir){
  const list=entries(),n=list.length;
  if(n>1)go(list[(list.indexOf(visible())+dir+n)%n])
 }
 function toggle(){shown=!shown;closePop();update();if(autoFit)fit()}
 function config(change){
  if(!free())return;
  const prior=snapshot();P.motion={...P.motion,...change};
  if(change.mode)remember(prior);else markChanged();
  $('celTint').classList.toggle('active',P.motion.onion);
  $('celTint').setAttribute('aria-pressed',String(P.motion.onion));ghosts()
 }
 function addBlank(){
  if(!free()||!moreLayer())return;
  const cur=visible(),idx=cur?P.layers.indexOf(cur)+1:P.layers.length;
  const cel=layer('Frame '+(entries().length+1));cel.hold=1;
  shown=true;closePop();closeSide();stopPlacing();LayerMasks.showOnly(false);sel=null;
  structure(()=>{P.layers.splice(idx,0,cel);P.active=idx;P.editMask=false;present(cel)},costLayer());
  if(!isStroke()||tool!=='brush')setTool('brush');
  scrollActive()
 }
 function toCel(l){
  if(!free()||!l)return;
  if(l.depth||!allowed(l)){toast('Choose a top-level layer outside a clipping group.');return}
  closePop();closeSide();shown=true;
  structure(()=>{l.hold=1;P.active=P.layers.indexOf(l);present(l);P.editMask=false})
 }
 function allowed(l){
  if(!l||l.depth||l.clip)return false;
  const kids=LayerStack.tree().root.kids,k=kids.findIndex(n=>n.l===l);
  return k>=0&&!kids[k+1]?.l.clip
 }
 function untag(l){
  if(!l?.hold||!free())return;
  closePop();closeSide();
  structure(()=>{delete l.hold;delete l.delayMs;l.visible=true;const list=entries();if(list.length&&!visible())present(list[0])})
 }
 function make(){
  if(!free())return;closeSide();closePop();
  if(has()){
   if(!shown){toggle();return}
   settings();return
  }
  const active=parent(P.active),candidates=LayerStack.tree().root.kids.map(n=>n.l).filter(l=>l.visible&&allowed(l));
  const start=btn('film','Animate this layer',()=>toCel(active),'animateCurrent','Animate this layer','primary');
  start.disabled=!allowed(active);
  const from=btn('layers','Use visible layers as frames',()=>{
   if(!free())return;closePop();shown=true;
   structure(()=>{for(const a of candidates)a.hold=1;const a=candidates.includes(active)?active:candidates[0];present(a);P.active=P.layers.indexOf(a);P.editMask=false})
  },'animateVisible','Use visible layers as frames','outline');
  from.disabled=candidates.length<2;
  floating(Desk.anchor(),box=>{
   box.className='mobileSheet celStart';
   const h=node('div','sheetHeading');
   h.append(node('strong','','Frame animation'),btn('x','Close animation setup',closePop));
   box.append(h,node('p','note','Draw one frame per layer or folder. Ordinary layers stay visible throughout your animation.'),start,
    btn('plus','Add a blank frame above the painting',addBlank,'startBlank','Add a blank frame','outline'),from,
    node('small','','Frames play from the bottom layer up. Clipping groups can be animated inside a folder.'))
  },400)
 }
 function duplicateCel(l){
  if(!free()||!l)return;closePop();
  const n=LayerStack.tree().nodes[P.layers.indexOf(l)];
  if(!n||!LayerStack.room(LayerStack.descendants(n).length,planeCost(n)/costLayer()))return;
  P.active=P.layers.indexOf(l);P.editMask=false;duplicate();
  if(A()!==l)go(A())
 }
 function shift(l,dir){
  if(!free())return;
  const arr=entries(),next=arr[arr.indexOf(l)+dir];if(!next)return;
  const t=LayerStack.tree(),items=t.root.kids;
  const a=items.findIndex(n=>n.l===l),b=items.findIndex(n=>n.l===next);
  if(!editableLock(l)||!editableLock(next))return;
  closePop();
  stackEdit(t,()=>{[items[a],items[b]]=[items[b],items[a]]},l)
 }

 function chooser(id,title,items,value){
  const el=node('select');el.id=id;el.setAttribute('aria-label',title);
  for(const [key,label] of items)el.add(new Option(label,key,false,key===value));
  return el
 }
 const modes=[['loop','Loop'],['bounce','Ping-pong'],['once','Play once']];
 function settings(){
  if(!has()||!free())return;
  closeSide();const l=visible(),sel=parent(P.active),frames=entries(),i=frames.indexOf(l);
  floating($('celOptions'),box=>{
   box.className='mobileSheet celStart';
   const top=node('div','sheetHeading');
   top.append(node('strong','','Animation'),btn('x','Close animation settings',closePop));
   const mode=chooser('celMode','Playback',modes,P.motion.mode);
   mode.onchange=()=>config({mode:mode.value});
   const summary=node('small','celSummary');
   function duration(){summary.textContent=frames.length+' frame'+(frames.length>1?'s':'')+' · '+(order().total/1000).toFixed(2)+' s'}
   mode.addEventListener('change',duration);duration();
   const row=node('div','celRow');row.append(summary,mode);
   const exact=node('small','gifTiming');
   let editing=null;
   function timing(key,n){
    if(!free())return;
    const first=editing!==key;editing=key;
    const prior=first?snapshot():null;
    if(key==='fps'){P.motion={...P.motion,fps:n};for(const item of frames)delete item.delayMs}
    else{l.hold=n;delete l.delayMs}
    if(first)remember(prior);else markChanged();
    duration();timingHint();
    $('celSpeed').textContent=frames.some(f=>f.delayMs)?'GIF':P.motion.fps+' fps';
    const b=$('cell-'+i);if(b){
     b.querySelector('small')?.remove();
     if(l.hold>1&&!l.delayMs)b.append(node('small','','×'+l.hold))
    }
   }
   function timingHint(){
    exact.hidden=!frames.some(f=>f.delayMs);
    exact.textContent=(l?.delayMs?'This drawing lasts '+l.delayMs+' ms. ':'')+'Changing Speed replaces GIF timing for all frames. Hold changes just this drawing.'
   }
   const endTiming=()=>{editing=null};
   box.append(top,row,slider('Speed','celFPS',P.motion.fps,1,30,' fps',fps=>timing('fps',fps),endTiming));
   if(l)box.append(slider('Hold','celHold',l.hold,1,60,'×',n=>timing('hold',n),endTiming));
   box.append(exact);timingHint();
   const toggleLight=btn('onion','Toggle onion skin',()=>{config({onion:!P.motion.onion});syncOnion()},'celGhost','Onion skin','outline');
   function syncOnion(){
    toggleLight.setAttribute('aria-pressed',String(P.motion.onion));toggleLight.classList.toggle('active',P.motion.onion);
    opacity.hidden=!P.motion.onion
   }
   const opacity=slider('Tint','celStrength',P.motion.tint,5,60,'%',tint=>config({tint}));
   const group=node('div','celPair');
   group.append(toggleLight,btn('collapse','Hide the animation timeline',toggle,'celCollapse','Hide timeline','outline'));
   box.append(group,opacity);syncOnion();
   if(l){
    const more=node('div','celPair'),move=node('div','celPair');
    const prev=btn('back','Move earlier',()=>shift(l,-1),'celEarlier','Move earlier','outline');
    const next=btn('next','Move later',()=>shift(l,1),'celLater','Move later','outline');
    prev.disabled=i<1;next.disabled=i>=frames.length-1;
    move.append(prev,next);
    const remove=btn('trash','Delete current frame',()=>{
     if(!free())return;closePop();P.active=P.layers.indexOf(l);P.editMask=false;layersUI();removeLayer()
    },'celDelete','Delete frame','outline danger');
    remove.disabled=!canRemove(LayerStack.tree().nodes[P.layers.indexOf(l)]);
    more.append(btn('duplicate','Duplicate current frame',()=>duplicateCel(l),'celCopy','Duplicate','outline'),remove);
    box.append(node('strong','celSub','Frame '+(i+1)+(l.name==='Frame '+(i+1)?'':' · '+l.name)),move,more)
   }
   if(sel.hold)box.append(btn('layers','Convert this frame to a regular layer',()=>untag(sel),'celDetach','Make this a fixed layer','outline'));
   else if(allowed(sel))box.append(btn('film','Animate selected layer',()=>toCel(sel),'celAttach','Animate selected layer','outline'));
   box.append(btn('play','Preview and export animation',preview,'celPreview','Preview & export','primary'),
    node('small','','Hold repeats this drawing for extra beats. Pink shows the previous drawing and blue shows the next.'))
  },410)
 }
 function sheetPlan(track){
  const n=track.frames.length,{w,h}=track;
  let best;
  for(let cols=1;cols<=n;cols++){
   const rows=Math.ceil(n/cols),a=w*cols,b=h*rows;
   const scale=Math.min(1,8192/a,8192/b,Math.sqrt(12e6/(a*b)));
   const quality=scale-.02*Math.abs(Math.log(a/b))-.03*(1-n/(cols*rows));
   if(!best||quality>best.quality)best={cols,rows,cw:Math.max(1,Math.floor(w*scale)),ch:Math.max(1,Math.floor(h*scale)),quality}
  }
  return best
 }
 async function spriteSheet(track,progress,signal){
  const {cols,rows,cw,ch}=sheetPlan(track),sheet=canvas(cw*cols,ch*rows),g=context(sheet);
  g.imageSmoothingQuality='high';
  try{
   for(let i=0;i<track.frames.length;i++){
    if(signal.aborted)throw new DOMException('Canceled','AbortError');
    g.drawImage(track.draw(i),i%cols*cw,Math.floor(i/cols)*ch,cw,ch);
    progress(i+1,track.frames.length);
    await new Promise(r=>setTimeout(r,0))
   }
   return await toBlob(sheet,'image/png')
  }finally{sheet.width=1}
 }
 function preview(){
  if(!has()||!free())return;
  closePop();closeSide();stopPlacing();space=false;
  const dlg=$('replay'),view=track(P,Math.min(1200,Math.round(Math.max(innerWidth,innerHeight)*devicePixelRatio)));
  const last=view.frames.length-1,end=view.times[last+1];
  const header=node('div','filmHeader'),title=node('div','filmTitle');
  const meta=(view.frames.some(f=>f.l.delayMs)?'GIF timing':P.motion.fps+' fps')+' · '+(end/1000).toFixed(2)+' s · '+modes.find(a=>a[0]===P.motion.mode)[1];
  title.append(node('strong','','Animation'),node('small','',meta));
  const close=btn('x','Close animation',leave,'closeReplay');
  header.append(title,close);
  const screen=node('div','screen'),picture=canvas(view.w,view.h),g=context(picture);
  picture.id='filmCanvas';picture.style.setProperty('--ratio',view.w/view.h);picture.classList.add('checkbg');
  screen.append(picture);
  const panel=node('div','celFooter'),controls=node('div','celRow'),count=node('output');
  const seek=node('input');seek.type='range';seek.min=0;seek.max=last;seek.id='celSeek';seek.setAttribute('aria-label','Animation frame');
  const play=btn('play','Play animation',togglePlay,'celPlay','','primary',21),back=btn('back','Previous frame',()=>step(-1),'celBack'),next=btn('next','Next frame',()=>step(1),'celNext');
  for(const el of [play,back,next,seek])el.disabled=!last;
  controls.append(play,back,seek,next,count);
  const format=chooser('celFormat','Animation format',[['gif','GIF'],['webm','WebM'],['sheet','PNG sheet'],['png','Still PNG']],'gif');
  const size=chooser('celSize','Export size',[],null),out=node('div','celRow');
  const save=btn('export','Save animation',encode,'celExport','Export','primary');
  out.append(format,size,save);
  const note=node('small','celNote'),progressBox=node('div','celRow'),status=node('span'),meter=node('progress');
  const abort=btn('x','Cancel export',()=>controller?.abort(),'celAbort');
  progressBox.append(status,meter,abort);progressBox.hidden=true;
  note.role='status';panel.append(controls,out,progressBox,note);
  dlg.classList.add('celDialog');dlg.setAttribute('aria-label','Animation preview and export');dlg.replaceChildren(header,screen,panel);
  let current=-1,raf=0,start=0,playing=false,controller=null,closed=false;
  function show(i){
   if(i===current)return;
   g.clearRect(0,0,view.w,view.h);g.drawImage(view.draw(i),0,0);
   current=i;seek.value=i;count.value=(view.frames[i].index+1)+' / '+entries().length;
   seek.style.setProperty('--pos',((i/(last||1))*100)+'%')
  }
  function pause(){
   playing=false;cancelAnimationFrame(raf);play.innerHTML=ic('play',21);play.setAttribute('aria-label','Play animation');play.title='Play animation'
  }
  function tick(t){
   if(!playing||closed)return;
   let elapsed=Math.max(0,t-start);
   if(!view.loop&&elapsed>=end){show(last);pause();return}
   elapsed%=end;
   let i=0;while(i<last&&view.times[i+1]<=elapsed)i++;
   show(i);raf=requestAnimationFrame(tick)
  }
  function togglePlay(){
   if(!last||controller)return;
   if(playing){pause();return}
   if(current===last&&!view.loop)show(0);
   playing=true;start=performance.now()-view.times[current];
   play.innerHTML=ic('pause',21);play.setAttribute('aria-label','Pause animation');play.title='Pause animation';
   raf=requestAnimationFrame(tick)
  }
  function step(by){if(!controller){pause();show((current+last+1+by)%(last+1))}}
  seek.oninput=()=>{pause();show(+seek.value)};
  picture.onclick=togglePlay;
  function refreshSizes(){
   const type=format.value,d=Math.max(P.width,P.height);
   size.replaceChildren();size.hidden=type==='png';
   const cap=Math.min(d,type==='gif'?960:type==='png'?d:1920);
   for(const v of [...new Set([480,720,960,1280,cap].filter(x=>x<=cap))]){
    size.add(new Option(v===d?'Original':v+' px',v,false,v===cap))
   }
   describe()
  }
  function describe(){
   note.classList.remove('danger');
   const alpha=!P.background;
   if(format.value==='sheet'){
    const f=+size.value/Math.max(P.width,P.height);
    const {cols,rows,cw,ch}=sheetPlan({frames:view.frames,w:Math.max(1,Math.round(P.width*f)),h:Math.max(1,Math.round(P.height*f))});
    note.textContent=cols+' × '+rows+' grid · '+cw+' × '+ch+' px per cell. One cell per drawing in playback order.'
   }else note.textContent=format.value==='png'?'Current frame at full resolution.':format.value==='webm'?'One cycle of video.'+(alpha?' Transparent areas become white.':''):'Animated GIF · up to 256 colors per frame.'+(alpha?' Hard transparency.':'')
  }
  format.onchange=refreshSizes;size.onchange=describe;
  async function encode(){
   if(controller||busy)return;
   pause();busy=true;controller=new AbortController();
   const signal=controller.signal,type=format.value;
   controls.inert=true;out.hidden=true;progressBox.hidden=false;abort.hidden=false;
   note.textContent='';note.classList.remove('danger');
   const progress=(n,total)=>{meter.max=total;meter.value=n;status.textContent='Encoding '+n+' / '+total};
   let movie;
   try{
    progress(0,last+1);
    await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
    movie=track(P,+size.value,type==='webm');
    const blob=type==='gif'?await MotionGIF.encode(movie,progress,signal):
      type==='webm'?await ReelVideo.exportVideo(movie,1,progress,signal):
      type==='sheet'?await spriteSheet(movie,progress,signal):await toBlob(movie.draw(current),'image/png');
    if(signal.aborted)return;
    abort.hidden=true;close.disabled=true;meter.value=meter.max;status.textContent='Saving…';
    const name=P.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,84)||'Drawing';
    const file=name+(type==='sheet'?' - Sprite sheet.png':type==='png'?' - Frame '+(view.frames[current].index+1)+'.png':'.'+type);
    if(await Device.save(blob,file))note.textContent='Exported '+file+' · '+(blob.size/1048576).toFixed(2)+' MB';
    else describe()
   }catch(e){
    if(!signal.aborted){note.classList.add('danger');note.textContent=e.message||'Export failed.'}
   }finally{
    movie?.dispose();busy=false;controller=null;controls.inert=false;out.hidden=false;progressBox.hidden=true;close.disabled=false;
    if(signal.aborted)note.textContent='Export canceled.'
   }
  }
  function release(){
   if(closed)return;closed=true;pause();view.dispose();picture.width=1;
   dlg.onkeydown=dlg.oncancel=dlg.onclose=null;dlg.replaceChildren();dlg.classList.remove('celDialog');dlg.setAttribute('aria-label','Timelapse player')
  }
  function leave(){if(controller){if(!abort.hidden)controller.abort();return}dlg.close();release()}
  dlg.oncancel=e=>{e.preventDefault();leave()};
  dlg.onclose=()=>{if(!dlg.open)release()};
  dlg.onkeydown=e=>{
   if(controller||e.target.matches('select,input,button'))return;
   if(e.key===' '){e.preventDefault();togglePlay()}
   else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  };
  refreshSizes();show(0);dlg.showModal();play.focus({preventScroll:true});togglePlay()
 }
 function init(){
  onion=canvas(1,1);onion.id='onion';onion.hidden=true;surface.after(onion);
  opener=btn('film','Show animation timeline',toggle,'showTimeline');opener.hidden=true;$('viewbar').append(opener);
  bar=node('section');bar.id='timeline';bar.hidden=true;bar.setAttribute('aria-label','Animation timeline');
  strip=node('div','celStrip');strip.id='celStrip';
  play=btn('play','Play and export animation',preview,'playTimeline','','primary',20);
  const read=btn('','Animation settings',settings,'celOptions');
  const speed=node('span'),idx=node('b');speed.id='celSpeed';idx.id='celReadout';read.append(idx,speed);
  const tint=btn('onion','Onion skin',()=>config({onion:!P.motion.onion}),'celTint','','',20);
  const more=btn('plus','New blank frame',addBlank,'celAdd','','',21);
  const opt=btn('sliders','Frame options',settings,'celTools');
  const prev=btn('stepBack','Previous frame (,)',()=>step(-1),'celPrev');
  const next=btn('stepForward','Next frame (.)',()=>step(1),'celNext');
  const copy=btn('duplicate','Duplicate frame (Alt+D)',()=>duplicateCel(visible()),'celDuplicate');
  play.title='Play and export animation (F9)';more.title='New blank frame (Alt+N)';
  strip.addEventListener('wheel',e=>{
   if(e.deltaX||!e.deltaY||e.ctrlKey)return;
   e.preventDefault();strip.scrollLeft+=e.deltaY*(e.deltaMode===1?18:1)
  },{passive:false});
  bar.append(prev,play,next,read,strip,more,copy,tint,opt);stage.after(bar)
 }
 return {init,step,blank:addBlank,duplicate:()=>duplicateCel(visible()),invalidate,has,entries,pack,restore,sync,select,go,update,stop,refresh,preview,make,settings,track,order,visible,allowed,toCel,untag}
})();
