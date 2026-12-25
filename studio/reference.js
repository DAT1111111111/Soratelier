/* A separate view above the stage. Its pixels never enter project serialization,
   the drawing surface or the recorded timelapse. */
const Reference=(()=>{
 let win,frame,photo,title,restore,fitButton,flipButton,grip,bar,source=null,filename='';
 let x=6,y=56,w=190,h=158,z=1,cx=0,cy=0,flip=false,mini=false,drag=null,anchor=null;
 const points=new Map();
 function clear(){
  points.clear();drag=anchor=null;
  if(win){win.hidden=restore.hidden=true;photo.replaceChildren()}
  if(source)source.width=1;source=null;filename='';mini=false
 }
 function bind(img,name){
  const s=Math.min(1,2048/Math.max(img.width,img.height)),c=canvas(Math.max(1,Math.round(img.width*s)),Math.max(1,Math.round(img.height*s)));
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);
  clear();source=c;filename=name||'Reference';title.textContent=filename;photo.append(c);
  w=Math.max(168,Math.min(310,stage.clientWidth*.48));h=Math.round(clamp(w*c.height/c.width,92,Math.min(w*1.28,stage.clientHeight*.45)));
  x=8;y=stage.clientHeight>275?58:6;flip=false;win.hidden=false;fit();position();
  toast('Click to pick a color. Scroll to zoom or drag the title to move.',3100)
 }
 async function load(file){
  if(!file||!P||busy||gesture)return;
  const target=P;busy=true;
  let img;
  try{
   if(file.size>70*1024*1024)throw Error('Choose an image under 70 MB.');
   img=await createImageBitmap(file);
   if(target===P)bind(img,file.name.replace(/\.[^.]+$/,''))
  }catch(e){message('Reference image',e.name==='InvalidStateError'?'Choose an image your device can open.':e.message)}
  finally{img?.close();busy=false}
 }
 function snapshot(){
  if(!P||busy||gesture)return;
  flushPaint();bind(surface,P.name)
 }
 function menu(){
  if(!P||gesture||busy)return;
  closeSide();closePop();
  floating(Desk.anchor(),box=>{
   box.className='mobileSheet celStart';
   const head=node('div','sheetHeading');head.append(node('strong','','Reference image'),btn('x','Close reference options',closePop));
   box.append(head,node('p','note','Keep a picture beside your canvas. The reference stays private to this editing session and is left out of saves and exports.'));
   const cmd=(icon,name,run,id,style='outline')=>box.append(btn(icon,name,()=>{closePop();run()},id,name,style));
   cmd('image',source?'Replace image':'Choose an image',()=>Device.pick('reference'),'refOpen','primary');
   cmd('layers','Use the current canvas',snapshot,'refSnapshot');
   if(source){
    cmd('fit','Show and fit reference',()=>{minimize(false);fit()},'refShow');
    cmd('palette','Extract palette',()=>Pigment.extract(source,filename),'refPalette');
    cmd('x','Remove reference',clear,'refRemove','outline danger')
   }
   box.append(node('small','','Drag the title to move, pull the lower right corner to resize or pinch inside the image to zoom. Tap a color to sample it.'))
  },400)
 }
 function position(){
  if(!source||mini)return;
  const W=stage.clientWidth,H=stage.clientHeight;if(W<20||H<20)return;
  w=clamp(w,Math.min(164,W-8),W-8);h=clamp(h,Math.min(72,H-46),Math.max(12,H-46));
  x=clamp(x,4,Math.max(4,W-w-4));y=clamp(y,4,Math.max(4,H-h-42));
  Object.assign(win.style,{left:x+'px',top:y+'px',width:w+'px',height:h+38+'px'});
  draw()
 }
 function base(){return Math.min(frame.clientWidth/source.width,frame.clientHeight/source.height)}
 function draw(){
  if(!source||mini||!frame.clientWidth||!frame.clientHeight)return;
  const s=base()*z,W=frame.clientWidth,H=frame.clientHeight;
  const sw=source.width*s,sh=source.height*s;
  cx=clamp(cx,-Math.max(0,(sw-W)/2),Math.max(0,(sw-W)/2));cy=clamp(cy,-Math.max(0,(sh-H)/2),Math.max(0,(sh-H)/2));
  const tx=W/2+cx+(flip?1:-1)*sw/2,ty=H/2+cy-sh/2;
  source.style.transform='matrix('+(flip?-s:s)+',0,0,'+s+','+tx+','+ty+')';
  source.style.imageRendering=s>4?'pixelated':'auto';
  flipButton.classList.toggle('active',flip);flipButton.setAttribute('aria-pressed',String(flip))
 }
 function fit(){z=1;cx=cy=0;draw()}
 function minimize(v){
  if(!source)return;mini=v;restore.hidden=!mini;win.hidden=mini;points.clear();drag=anchor=null;
  if(!mini)position()
 }
 function local(e){
  const r=frame.getBoundingClientRect();return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
 }
 function sample(p){
  if(!source||busy)return;
  const a=base()*z,X=Math.floor((p.x-cx)*(flip?-1:1)/a+source.width/2),Y=Math.floor((p.y-cy)/a+source.height/2);
  if(X<0||X>=source.width||Y<0||Y>=source.height)return;
  const [r,g,b,alpha]=source.getContext('2d').getImageData(X,Y,1,1).data;
  if(!alpha){toast('That pixel is transparent.');return}
  const c=RGBhex(r,g,b);
  if(LayerStack.isMask())LayerMasks.setShade(LayerMasks.luminance([r,g,b],0));
  else setColor(c);
  toast('Picked '+c.toUpperCase(),1100)
 }
 function center(){
  const [a,b]=[...points.values()];
  if(!b)return {...a,d:1};
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function start(tap){anchor=points.size?{...center(),cx,cy,z,tap}:null}
 function press(e){
  if(gesture||busy||e.button>0||e.target.closest('button')||drag||!source)return;
  const s=e.target.closest('#refGrip')?'resize':e.target.closest('#refTitle')?'move':null;
  if(s&&points.size)return;
  if(!s&&points.size>=2)return;
  e.preventDefault();win.setPointerCapture(e.pointerId);
  if(s)drag={id:e.pointerId,x,y,w,h,fromX:e.clientX,fromY:e.clientY,s};
  else{points.set(e.pointerId,local(e));start(points.size===1)}
 }
 function move(e){
  if(drag?.id===e.pointerId){
   const dx=e.clientX-drag.fromX,dy=e.clientY-drag.fromY;
   if(drag.s==='move'){x=drag.x+dx;y=drag.y+dy}
   else{w=Math.min(stage.clientWidth-x-4,drag.w+dx);h=Math.min(stage.clientHeight-y-42,drag.h+dy)}
   position();return
  }
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,local(e));
  const c=center(),a=anchor;
  if(a.tap&&Math.hypot(c.x-a.x,c.y-a.y)<5)return;
  a.tap=false;z=clamp(a.z*c.d/a.d,1,24);
  cx=c.x-(a.x-a.cx)*z/a.z;cy=c.y-(a.y-a.cy)*z/a.z;draw()
 }
 function end(e){
  if(e.pointerId===drag?.id)drag=null;
  if(!points.has(e.pointerId))return;
  if(e.type==='pointerup'&&anchor?.tap&&points.size===1)sample(local(e));
  points.delete(e.pointerId);start(false)
 }
 function init(){
  const file=node('input');file.type='file';file.id='referenceFile';file.accept='image/*';file.hidden=true;
  file.onchange=()=>{load(file.files[0]);file.value=''};document.body.append(file);
  win=node('aside','floating');win.id='refWindow';win.hidden=true;win.setAttribute('aria-label','Floating reference image');
  bar=node('div','refControls');const handle=node('div');handle.id='refTitle';handle.innerHTML=ic('handle',16);
  title=node('span');handle.append(title);
  fitButton=btn('fit','Fit reference',fit,'refFit','','',16);
  flipButton=btn('flip','Mirror reference',()=>{flip=!flip;cx*=-1;draw()},'refFlip','','',16);
  bar.append(handle,fitButton,flipButton,btn('minus','Minimize reference',()=>minimize(true),'refMin','','',17),btn('x','Close reference',clear,'refClose','','',17));
  frame=node('div','checkbg');frame.id='refFrame';photo=node('div');frame.append(photo);
  grip=node('div');grip.id='refGrip';grip.title='Resize reference';grip.innerHTML=ic('resizeGrip',14);
  win.append(bar,frame,grip);stage.append(win);
  restore=btn('image','Restore reference',()=>minimize(false),'refRestore','','floating',21);restore.hidden=true;stage.append(restore);
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
   win.addEventListener(type,e=>{
    e.stopPropagation();
    if(type==='pointerdown')press(e);else if(type==='pointermove')move(e);else end(e)
   })
  }
  frame.onwheel=e=>{
   e.preventDefault();e.stopPropagation();const p=local(e),prev=z;
   z=clamp(z*Math.exp(-clamp(e.deltaY,-200,200)*.0025),1,24);
   cx=p.x-(p.x-cx)*z/prev;cy=p.y-(p.y-cy)*z/prev;draw()
  };
  new ResizeObserver(position).observe(stage)
 }
 return {init,load,menu,clear,get image(){return source},get title(){return filename}}
})();
