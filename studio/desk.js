/* One editor, with optional native file dialogs in the Windows build. */
const Device=(()=>{
 const desktop=typeof soraDesktop==='object'&&!!soraDesktop;
 const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
 function project(id){if(desktop)soraDesktop.setProject(id)}
 async function save(blob,name,kind,saveAs=true){
  if(!desktop){download(blob,name);return name}
  try{return await nativeSave(blob,name,kind||name.split('.').pop().toLowerCase(),saveAs)}
  catch(e){throw Error(nativeError(e))}
 }
 function pick(kind){
  if(desktop)return nativeOpen(kind==='reference'?'reference':kind==='layer');
  $(({reference:'referenceFile',layer:'importFile',psd:'openPSD'})[kind]||'openFile').click()
 }
 return {desktop,key,project,save,pick}
})();
const Desk=(()=>{
 const key='Soratelier.drawing.preferences',prefs={finger:true,picker:true,gestures:true,pressure:true};
 try{const s=JSON.parse(localStorage.getItem(key)||'{}');for(const k in prefs)if(typeof s[k]==='boolean')prefs[k]=s[k]}catch{}
 function store(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{toast('Changes apply to this session only.')}}
 function setFinger(v){fingers=prefs.finger=!!v;store()}
 function setPressure(v){pressure=prefs.pressure=!!v;store()}
 function settings(){
  const list=node('div','deskPrefs');list.append(Appearance.panel(true));
  for(const [k,title,description] of [
   ['pressure','Pen pressure','Vary brush size with pressure on supported tablets and pens.'],
   ['finger','Draw with a finger','Turn off to pan with one finger while drawing with a pen or mouse.'],
   ['picker','Hold to pick a color','With finger drawing on, press and hold the canvas to sample a color.'],
   ['gestures','Tap to undo and redo','Tap with two fingers to undo or three to redo. Pinch to zoom and drag to pan.']
  ]){
   const row=toggleLabel('',prefs[k],v=>{
    if(k==='finger')setFinger(v);else if(k==='pressure')setPressure(v);else{prefs[k]=v;store()}
   });
   row.firstChild.id='pref-'+k;
   const txt=node('span');txt.append(node('strong','',title),node('small','',description));row.append(txt);list.append(row)
  }
  modal('Drawing preferences',list,'Done')
 }
 function anchor(){return $('navCreate').offsetWidth?$('navCreate'):$('mobileMenu')}
 function init(){
  fingers=prefs.finger;pressure=prefs.pressure;
  $('nav').prepend(btn('gallery','My paintings (Ctrl+Shift+O)',Gallery.home,'myPaintings'));
  // Keep the zoom choice when opening the timeline or temporarily entering focus mode.
  let lastW=0,lastH=0;
  new ResizeObserver(()=>{
   const w=stage.clientWidth,h=stage.clientHeight;
   if(w===lastW&&h===lastH||!w||!h)return;
   lastW=w;lastH=h;
   if(P&&!Gallery.visible()&&autoFit&&!Workshop.current)fit()
  }).observe(stage)
 }
 return {prefs,settings,setFinger,setPressure,init,anchor}
})();
