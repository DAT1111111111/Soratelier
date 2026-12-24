/* Hold a one-finger contact until a drag or tap is recognized. A second
   contact takes ownership of the stream before a dab, fill or text insertion. */
const Touch=(()=>{
 const contacts=new Map();
 let first=null,mode='',basis=null,began=0,most=0,moved=false,timer=null,pen=null;
 const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 const location=e=>({clientX:e.clientX,clientY:e.clientY});
 function pair(){
  const [a,b]=Array.from(contacts.values()),box=stage.getBoundingClientRect();
  return {x:(a.now.clientX+b.now.clientX)*.5-box.left,y:(a.now.clientY+b.now.clientY)*.5-box.top,
    d:Math.max(4,distance(a.now,b.now)),z:zoom,ox:offsetX,oy:offsetY}
 }
 function reset(){
  clearTimeout(timer);contacts.clear();touches.clear();first=null;basis=null;mode='';most=0;moved=false
 }
 function interrupt(){
  if(gesture)stopGesture(true);
  if(Workshop.current?.drag)Workshop.release({pointerId:Workshop.current.drag.id},true);
  pen=null;reset()
 }
 function down(e){
  if(!P||busy||dialog.open||$('replay').open||e.target.closest('.floating'))return;
  if(e.pointerType!=='touch'){
   if(e.pointerType==='pen'){
    if(contacts.size)interrupt();
    pen=e.pointerId
   }
   startPointer(e);return
  }
  e.preventDefault();
  if(pen!=null||gesture?.pen||e.button!==0)return;
  if(!contacts.size&&gesture)return;
  stage.setPointerCapture(e.pointerId);
  const start=location(e);contacts.set(e.pointerId,{start,now:start});
  most=Math.max(most,contacts.size);clearTimeout(timer);
  if(contacts.size===1){
   first=e;began=e.timeStamp;mode='wait';moved=false;
   if(Phone.prefs.picker&&fingers&&!placing&&!Perspective.editing&&!Workshop.current&&
     ['brush','eraser','blur','smudge'].includes(tool)&&inside(coordinates(e))){
    timer=setTimeout(()=>{
     if(mode!=='wait'||!first||moved)return;
     mode='sample';samplePoint(coordinates(first));toast('Picked '+color.toUpperCase(),850)
    },440)
   }
  }else{
   if(mode==='draw'){
    if(Workshop.current)Workshop.release(first,true);
    else stopGesture(true);
    touches.clear()
   }
   mode='multi';basis=pair()
  }
 }
 function move(e){
  if(e.pointerType!=='touch'){updatePointer(e);return}
  const here=contacts.get(e.pointerId);if(!here)return;
  here.now=location(e);
  const dist=distance(here.start,here.now);
  if(dist>7)moved=true;
  if(mode==='multi'){
   if(contacts.size<2||!moved)return;
   const q=pair(),b=basis;
   zoom=clamp(b.z*q.d/b.d,.01,48);
   offsetX=q.x-(b.x-b.ox)*zoom/b.z;offsetY=q.y-(b.y-b.oy)*zoom/b.z;
   autoFit=false;place();return
  }
  if(mode==='sample'){samplePoint(coordinates(e));return}
  if(mode==='wait'){
   if(dist<2.1)return;
   clearTimeout(timer);mode='draw';startPointer(first)
  }
  if(mode==='draw')updatePointer(e)
 }
 function up(e,bad){
  if(e.pointerType!=='touch'){
   if(e.pointerId===pen)pen=null;
   release(e,bad);return
  }
  const point=contacts.get(e.pointerId);if(!point)return;
  clearTimeout(timer);
  if(bad||distance(point.start,location(e))>7)moved=true;
  contacts.delete(e.pointerId);
  if(mode==='multi'){
   if(contacts.size>=2)basis=pair();
   if(contacts.size===0){
    const count=most,action=Phone.prefs.gestures&&!moved&&e.timeStamp-began<340&&
      !Workshop.current&&!Perspective.editing&&!placing&&!dialog.open&&!busy;
    reset();
    if(action&&(count===2||count===3)){
     const undo=count===2,available=undo?undoList.length:redoList.length;
     if(available){travel(undo);toast(undo?'Undo':'Redo',760)}
    }
   }
   return
  }
  if(mode==='wait'&&!bad){startPointer(first);mode='draw'}
  if(mode==='draw')release(e,bad);
  if(mode==='sample'&&!bad)toast('Picked '+color.toUpperCase(),950);
  reset()
 }
 // A WebView can suppress a click immediately after a fast swipe. Handle
 // quiet taps on fixed buttons at touch-end. Scrolling controls keep native events.
 function fixedButtons(){
  let pressed=null;
  const target='header button,#dock button,#viewbar button';
  document.addEventListener('touchstart',e=>{
   pressed=null;
   const b=e.target.closest(target);
   if(b&&e.touches.length===1&&!b.disabled&&!b.closest('[inert]')){
    const t=e.touches[0];pressed={b,x:t.clientX,y:t.clientY}
   }
  },{capture:true,passive:true});
  document.addEventListener('touchcancel',()=>{pressed=null},true);
  document.addEventListener('touchend',e=>{
   const a=pressed;pressed=null;
   if(!a||e.touches.length||!e.cancelable||!a.b.isConnected||a.b.disabled||a.b.closest('[inert]'))return;
   const t=e.changedTouches[0];
   if(Math.hypot(t.clientX-a.x,t.clientY-a.y)>11||!a.b.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
   e.preventDefault();a.b.click()
  },{capture:true,passive:false})
 }
 function setup(){
  fixedButtons();
  stage.onpointerdown=down;stage.onpointermove=move;
  stage.onpointerup=e=>up(e,false);
  stage.onpointercancel=stage.onlostpointercapture=e=>up(e,true);
  window.addEventListener('blur',interrupt);
  document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea'))e.preventDefault()})
 }
 return {setup,interrupt}
})();
